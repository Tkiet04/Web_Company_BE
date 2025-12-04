import { getAllProductsResponse, GetProductForSelect, GetProductForSelectResponse } from "../types/response/product";
import { ResponseHelper } from "../utils/response";
import { extractListQueryParams } from "../utils/parser";
import { AppError } from "../utils/AppError";
import {
    AuthenticatedRequest,
    ParamsRequest,
    QueryRequest,
} from "../types/request";
import { ListProductsRequest, CreateProductRequest, UpdateProductRequest } from "../types/request/product";
import * as productDb from "../db/product.db-prisma";
import { STATUS } from "../constant";
import { SORT_DIRECTION } from "../constant/sort_direction.constant";
import { minioClient, ensureProductBucket, getProductBucketName, getPublicUrl } from "../config/minio.config";
import mime from "mime-types";
import path from "path";
import fs from "fs";
import { ALLOWED_IMAGE_EXTS, CONTENT_TYPE_FALLBACK } from "../constant";

const normalizeCreatedOn = (input: unknown): Date | undefined => {
    if (!input) return undefined;
    if (input instanceof Date) return isNaN(input.getTime()) ? undefined : input;
    if (typeof input === "number") {
        const d = new Date(input);
        return isNaN(d.getTime()) ? undefined : d;
    }
    if (typeof input === "string") {
        const num = Number(input.trim());
        const d = Number.isFinite(num) ? new Date(num) : new Date(input);
        return isNaN(d.getTime()) ? undefined : d;
    }
    return undefined;
};

// Validation function for combo products
const validateComboProducts = async (
    childrenIds: bigint[] | undefined,
    childrenQuantities: number[] | undefined,
    currentProductType?: string
) => {
    if (!childrenIds || !childrenQuantities || childrenIds.length === 0) {
        return;
    }

    // Lấy thông tin tất cả sản phẩm con (chỉ gọi database 1 lần)
    const childProducts = await Promise.all(
        childrenIds.map(id => productDb.findProductById(id.toString()))
    );

    // Kiểm tra từng sản phẩm con
    for (let i = 0; i < childProducts.length; i++) {
        const childProduct = childProducts[i];
        if (!childProduct) {
            throw AppError.validation(`Không tìm thấy sản phẩm con với ID: ${childrenIds[i]}`);
        }

        // Kiểm tra chỉ được chọn sản phẩm con thuộc loại PRODUCT (không cho phép COMBO lồng COMBO)
        if (currentProductType === "COMBO" && childProduct.productType === "COMBO") {
            throw AppError.validation(
                `Không được phép chọn sản phẩm COMBO làm sản phẩm con. Sản phẩm "${childProduct.name}" (ID: ${childrenIds[i]}) là COMBO.`
            );
        }
    }

    // Kiểm tra số lượng mỗi sản phẩm con phải > 0 và kiểm tra UOM
    for (let i = 0; i < childrenQuantities.length; i++) {
        const quantity = childrenQuantities[i];
        const childProduct = childProducts[i];
        
        if (quantity <= 0) {
            throw AppError.validation(
                `Số lượng sản phẩm con phải lớn hơn 0. Sản phẩm con thứ ${i + 1} có số lượng: ${quantity}`
            );
        }

        // Kiểm tra số thập phân chỉ được phép với đơn vị khối lượng
        if (childProduct && !Number.isInteger(quantity)) {
            const uom = childProduct.uom?.toLowerCase() || '';
            const weightUnits = ['kg', 'g', 'lb', 'oz', 'ton', 'tấn', 'gram', 'kilogram', 'pound', 'ounce'];
            const isWeightUnit = weightUnits.some(unit => uom.includes(unit));
            
            if (!isWeightUnit) {
                throw AppError.validation(
                    `Số lượng sản phẩm con phải là số nguyên. Sản phẩm "${childProduct.name}" có UOM: ${childProduct.uom}, số lượng: ${quantity}`
                );
            }
        }
    }

    // Kiểm tra không được trùng sản phẩm con trong cùng combo
    const uniqueChildrenIds = new Set<string>();
    const mergedChildrenIds: bigint[] = [];
    const mergedChildrenQuantities: number[] = [];

    for (let i = 0; i < childrenIds.length; i++) {
        const childId = childrenIds[i].toString();
        const quantity = childrenQuantities[i];

        if (uniqueChildrenIds.has(childId)) {
            // Nếu trùng, tìm index trong merged arrays và cộng dồn số lượng
            const existingIndex = mergedChildrenIds.findIndex(id => id.toString() === childId);
            if (existingIndex !== -1) {
                mergedChildrenQuantities[existingIndex] += quantity;
            }
        } else {
            // Nếu chưa có, thêm vào arrays
            uniqueChildrenIds.add(childId);
            mergedChildrenIds.push(childrenIds[i]);
            mergedChildrenQuantities.push(quantity);
        }
    }

    // Trả về arrays đã được gộp
    return {
        mergedChildrenIds,
        mergedChildrenQuantities
    };
};

const cleanupTempFiles = (files: Express.Multer.File[]) => {
    files.forEach((file) => {
        try {
            if (fs.existsSync(file.path)) {
                fs.unlinkSync(file.path);
                console.log(`Đã xóa file tạm: ${file.path}`);
            }
        } catch (err) {
            console.warn(`Không thể xóa file tạm ${file.path}: ${String(err)}`);
        }
    });
};

const cleanupTempFile = (file: Express.Multer.File) => {
    try {
        if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
            console.log(`Đã xóa file tạm: ${file.path}`);
        }
    } catch (err) {
        console.warn(`Không thể xóa file tạm ${file.path}: ${String(err)}`);
    }
};

interface ProductRequestWithFiles<TBody> extends AuthenticatedRequest<{}, TBody> {
    files?: Express.Multer.File[] | { [fieldname: string]: Express.Multer.File[] };
    file?: Express.Multer.File;
}

interface ProductUpdateRequestWithFiles<TBody> extends AuthenticatedRequest<{ id: string }, TBody> {
    files?: Express.Multer.File[] | { [fieldname: string]: Express.Multer.File[] };
    file?: Express.Multer.File;
}

async function uploadProductImages(
    productId: string,
    thumbnailFile?: Express.Multer.File,
    imageFiles?: Express.Multer.File[]
): Promise<{ thumbnailUrl: string | null; imageUrls: string[] }> {
    await ensureProductBucket();
    const bucketName = getProductBucketName();

    let thumbnailUrl: string | null = null;
    const imageUrls: string[] = [];

    if (thumbnailFile) {
        try {
            const thumbnailExt = path.extname(thumbnailFile.originalname).toLowerCase().replace(".", "");
            const thumbnailName = `1.${thumbnailExt}`;
            const thumbnailPath = `Product/${productId}/${thumbnailName}`;

            let contentType = mime.lookup(thumbnailFile.originalname) || CONTENT_TYPE_FALLBACK;
            if (ALLOWED_IMAGE_EXTS.has(thumbnailExt)) {
                contentType = `image/${thumbnailExt}`;
            }

            await minioClient.fPutObject(bucketName, thumbnailPath, thumbnailFile.path, {
                "Content-Type": contentType,
            });

            thumbnailUrl = getPublicUrl(bucketName, thumbnailPath);

            cleanupTempFile(thumbnailFile);
        } catch (err) {
            console.warn(`Không thể upload thumbnail: ${String(err)}`);
            cleanupTempFile(thumbnailFile);
        }
    }

    if (imageFiles && imageFiles.length > 0) {
        for (let i = 0; i < Math.min(imageFiles.length, 3); i++) {
            try {
                const file = imageFiles[i];
                const ext = path.extname(file.originalname).toLowerCase().replace(".", "");
                const imageName = `${i + 2}.${ext}`;
                const imagePath = `Product/${productId}/${imageName}`;

                let contentType = mime.lookup(file.originalname) || CONTENT_TYPE_FALLBACK;
                if (ALLOWED_IMAGE_EXTS.has(ext)) {
                    contentType = `image/${ext}`;
                }

                await minioClient.fPutObject(bucketName, imagePath, file.path, {
                    "Content-Type": contentType,
                });

                imageUrls.push(getPublicUrl(bucketName, imagePath));

                cleanupTempFile(file);
            } catch (err) {
                console.warn(`Không thể upload image ${i + 1}: ${String(err)}`);
                cleanupTempFile(imageFiles[i]);
            }
        }
    }

    return { thumbnailUrl, imageUrls };
}

export const listProducts = async (req: QueryRequest<ListProductsRequest>) => {
    const { pagination, filters } = extractListQueryParams<ListProductsRequest>(
        req.query
    );
    const { data, total } = await productDb.findAllProducts({
        pageNum: pagination.pageNum,
        pageSize: pagination.pageSize,
        search: filters.search,
        productType: filters.productType,
        categoryId: filters.categoryId,
        startDate: filters.startDate,
        endDate: filters.endDate,
        status: filters.status,
        sortBy: filters.sortBy,
        sortDirection: (filters.sortDirection as any) ?? SORT_DIRECTION.DESC,
    });
    return ResponseHelper.paginated(
        data,
        { ...pagination, total },
        "Lấy danh sách sản phẩm thành công"
    );
};

export const getProductsForSelect = async (
    req: QueryRequest<{ search?: string }>
): Promise<GetProductForSelectResponse> => {
    const { search } = req.query;
    const result = await productDb.getProductsForSelect(search);
    const data: GetProductForSelect[] = result.map((item) => ({
        Id: item.Id.toString(),
        Name: item.Name ?? "",
        Price: item.Price,
        Currency: item.Currency
    }));
    return ResponseHelper.success(data, "Lấy sản phẩm thành công!");
};

export const createProduct = async (
    req: ProductRequestWithFiles<CreateProductRequest>
) => {
    const { name } = req.body;
    if (!name) {
        throw AppError.validation("Tên sản phẩm là bắt buộc");
    }

    let categoryId: bigint[] | undefined;
    let childrenIds: bigint[] | undefined;
    let childrenQuantities: number[] | undefined;

    if (req.body.categoryId) {
        if (typeof req.body.categoryId === 'string') {
            try {
                categoryId = JSON.parse(req.body.categoryId).map((id: any) => BigInt(id));
            } catch {
                throw AppError.validation("categoryId phải là mảng hợp lệ");
            }
        } else if (Array.isArray(req.body.categoryId)) {
            categoryId = req.body.categoryId.map((id: any) => BigInt(id));
        } else {
            throw AppError.validation("categoryId phải là mảng");
        }
    }

    if (req.body.childrenIds) {
        if (typeof req.body.childrenIds === 'string') {
            try {
                childrenIds = JSON.parse(req.body.childrenIds).map((id: any) => BigInt(id));
            } catch {
                throw AppError.validation("childrenIds phải là mảng hợp lệ");
            }
        } else if (Array.isArray(req.body.childrenIds)) {
            childrenIds = req.body.childrenIds.map((id: any) => BigInt(id));
        } else {
            throw AppError.validation("childrenIds phải là mảng");
        }
    }

    if (req.body.childrenQuantities) {
        if (typeof req.body.childrenQuantities === 'string') {
            try {
                childrenQuantities = JSON.parse(req.body.childrenQuantities).map((qty: any) => Number(qty));
            } catch {
                throw AppError.validation("childrenQuantities phải là mảng hợp lệ");
            }
        } else if (Array.isArray(req.body.childrenQuantities)) {
            childrenQuantities = req.body.childrenQuantities.map((qty: any) => Number(qty));
        } else {
            throw AppError.validation("childrenQuantities phải là mảng");
        }
    }

    // Validate childrenIds và childrenQuantities nếu có
    if (childrenIds || childrenQuantities) {
        if (!childrenIds || !childrenQuantities) {
            throw AppError.validation("Cả childrenIds và childrenQuantities phải được cung cấp cùng lúc");
        }
        
        if (childrenIds.length !== childrenQuantities.length) {
            throw AppError.validation("childrenIds và childrenQuantities phải có cùng độ dài");
        }
        
        const validationResult = await validateComboProducts(childrenIds, childrenQuantities, req.body.productType);
        if (validationResult) {
            childrenIds = validationResult.mergedChildrenIds;
            childrenQuantities = validationResult.mergedChildrenQuantities;
        }
    }

    if (req.body.productCode) {
        const existingProductCode = await productDb.findByProductCode(req.body.productCode);
        if (existingProductCode) {
            throw AppError.conflict(
                `Mã sản phẩm ${req.body.productCode} đã tồn tại trên hệ thống`
            );
        }
    }

    if (req.body.sku) {
        const existingSKU = await productDb.findBySKU(req.body.sku);
        if (existingSKU) {
            throw AppError.conflict(
                `SKU ${req.body.sku} đã tồn tại trên hệ thống`
            );
        }
    }

    if (req.body.barcode) {
        const existingBarcode = await productDb.findByBarcode(req.body.barcode);
        if (existingBarcode) {
            throw AppError.conflict(
                `Barcode ${req.body.barcode} đã tồn tại trên hệ thống`
            );
        }
    }

    const created = await productDb.createProduct({
        productCode: req.body.productCode,
        productType: req.body.productType,
        categoryId: categoryId,
        childrenIds: childrenIds,
        childrenQuantities: childrenQuantities,
        priceId: req.body.priceId ? BigInt(req.body.priceId) : undefined,
        name: req.body.name,
        description: req.body.description,
        sku: req.body.sku,
        barcode: req.body.barcode,
        uom: req.body.uom,
        note: req.body.note,
        createdBy: req.user.name,
        status: req.body.status,
    });

    let thumbnailUrl: string | null = null;
    let imageUrls: string[] = [];

    if (req.files && (Array.isArray(req.files) ? req.files.length > 0 : Object.keys(req.files).length > 0)) {
        const productId = (created as any).Id?.toString() || (created as any).id;

        const files = Array.isArray(req.files) ? req.files : Object.values(req.files).flat();

        const thumbnailFile = files.length > 0 ? files[0] : undefined;
        const additionalFiles = files.length > 1 ? files.slice(1) : [];

        const uploadedImages = await uploadProductImages(
            productId,
            thumbnailFile,
            additionalFiles
        );
        thumbnailUrl = uploadedImages.thumbnailUrl;
        imageUrls = uploadedImages.imageUrls;

        await productDb.updateProduct(productId, {
            thumbnailUrl: thumbnailUrl || undefined,
            imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
            modifiedBy: req.user.name,
        });

    }

    const productId = (created as any).Id?.toString() || (created as any).id;
    const productWithImages = await productDb.findProductById(productId);
    return ResponseHelper.success(
        productWithImages,
        "Tạo sản phẩm thành công",
        "PRODUCT_CREATED",
        201
    );
};

export const updateProduct = async (
    req: ProductUpdateRequestWithFiles<UpdateProductRequest>
) => {
    const { id } = req.params;
    const existing = await productDb.findProductById(id);
    if (!existing) throw AppError.notFound("Không tìm thấy sản phẩm");

    let categoryId: bigint[] | undefined;
    let childrenIds: bigint[] | undefined;
    let childrenQuantities: number[] | undefined;

    if (req.body.categoryId) {
        if (typeof req.body.categoryId === 'string') {
            try {
                categoryId = JSON.parse(req.body.categoryId).map((id: any) => BigInt(id));
            } catch {
                throw AppError.validation("categoryId phải là mảng hợp lệ");
            }
        } else if (Array.isArray(req.body.categoryId)) {
            categoryId = req.body.categoryId.map((id: any) => BigInt(id));
        } else {
            throw AppError.validation("categoryId phải là mảng");
        }
    }

    if (req.body.childrenIds) {
        if (typeof req.body.childrenIds === 'string') {
            try {
                childrenIds = JSON.parse(req.body.childrenIds).map((id: any) => BigInt(id));
            } catch {
                throw AppError.validation("childrenIds phải là mảng hợp lệ");
            }
        } else if (Array.isArray(req.body.childrenIds)) {
            childrenIds = req.body.childrenIds.map((id: any) => BigInt(id));
        } else {
            throw AppError.validation("childrenIds phải là mảng");
        }
    }

    if (req.body.childrenQuantities) {
        if (typeof req.body.childrenQuantities === 'string') {
            try {
                childrenQuantities = JSON.parse(req.body.childrenQuantities).map((qty: any) => Number(qty));
            } catch {
                throw AppError.validation("childrenQuantities phải là mảng hợp lệ");
            }
        } else if (Array.isArray(req.body.childrenQuantities)) {
            childrenQuantities = req.body.childrenQuantities.map((qty: any) => Number(qty));
        } else {
            throw AppError.validation("childrenQuantities phải là mảng");
        }
    }

    // Validate childrenIds và childrenQuantities nếu có
    if (childrenIds || childrenQuantities) {
        if (!childrenIds || !childrenQuantities) {
            throw AppError.validation("Cả childrenIds và childrenQuantities phải được cung cấp cùng lúc");
        }
        
        if (childrenIds.length !== childrenQuantities.length) {
            throw AppError.validation("childrenIds và childrenQuantities phải có cùng độ dài");
        }
        
        const validationResult = await validateComboProducts(childrenIds, childrenQuantities, req.body.productType);
        if (validationResult) {
            childrenIds = validationResult.mergedChildrenIds;
            childrenQuantities = validationResult.mergedChildrenQuantities;
        }
    }

    if (req.body.productCode && req.body.productCode !== existing.productCode) {
        const existingProductCode = await productDb.findByProductCode(req.body.productCode);
        if (existingProductCode && existingProductCode.Id !== BigInt(id)) {
            throw AppError.conflict(
                "Mã sản phẩm đã tồn tại trên hệ thống",
                "DUPLICATE_PRODUCT_CODE"
            );
        }
    }

    if (req.body.sku && req.body.sku !== existing.sku) {
        const existingSKU = await productDb.findBySKU(req.body.sku);
        if (existingSKU && existingSKU.Id !== BigInt(id)) {
            throw AppError.conflict(
                "SKU đã tồn tại trên hệ thống",
                "DUPLICATE_SKU"
            );
        }
    }

    if (req.body.barcode && req.body.barcode !== existing.barcode) {
        const existingBarcode = await productDb.findByBarcode(req.body.barcode);
        if (existingBarcode && existingBarcode.Id !== BigInt(id)) {
            throw AppError.conflict(
                "Barcode đã tồn tại trên hệ thống",
                "DUPLICATE_BARCODE"
            );
        }
    }

    const updated = await productDb.updateProduct(id, {
        ...req.body,
        categoryId: categoryId,
        childrenIds: childrenIds,
        childrenQuantities: childrenQuantities,
        priceId: req.body.priceId ? BigInt(req.body.priceId) : undefined,
        modifiedBy: req.user.name,
    });

    if (req.files && (Array.isArray(req.files) ? req.files.length > 0 : Object.keys(req.files).length > 0)) {
        const files = Array.isArray(req.files) ? req.files : Object.values(req.files).flat();

        const thumbnailFile = files.length > 0 ? files[0] : undefined;
        const additionalFiles = files.length > 1 ? files.slice(1) : [];

        const uploadedImages = await uploadProductImages(
            id,
            thumbnailFile,
            additionalFiles
        );

        await productDb.updateProduct(id, {
            thumbnailUrl: uploadedImages.thumbnailUrl || undefined,
            imageUrls: uploadedImages.imageUrls.length > 0 ? uploadedImages.imageUrls : undefined,
            modifiedBy: req.user.name,
        });
    }

    const productWithImages = await productDb.findProductById(id);
    return ResponseHelper.success(
        productWithImages,
        "Cập nhật sản phẩm thành công",
        "PRODUCT_UPDATED"
    );
};

export const getProductDetail = async (req: ParamsRequest<{ id: string }>) => {
    const { id } = req.params;
    const product = await productDb.findProductById(id);
    if (!product) throw AppError.notFound("Không tìm thấy sản phẩm");

    return ResponseHelper.success(
        product,
        "Lấy thông tin sản phẩm thành công"
    );
};

export const deleteProduct = async (
    req: AuthenticatedRequest<{ id: string }, {}>
) => {
    const { id } = req.params;
    const existing = await productDb.findProductById(id);
    if (!existing) throw AppError.notFound("Không tìm thấy sản phẩm");

    await productDb.deleteProduct(id, req.user.name);
    return ResponseHelper.success(
        null,
        "Xóa sản phẩm thành công",
        "PRODUCT_DELETED"
    );
};

export const getProductCountGroupedByCategory = async (
    req: QueryRequest<{
        pageNum?: number;
        pageSize?: number;
        search?: string;
        status?: string;
        sortBy?: string;
        sortDirection?: "asc" | "desc";
    }>
) => {
    const { pagination, filters } = extractListQueryParams(req.query);
    const { search, status } = filters;

    const { data, total } = await productDb.getProductCountGroupedByCategory({
        pageNum: pagination.pageNum,
        pageSize: pagination.pageSize,
        search,
        status,
        sortBy: filters.sortBy,
        sortDirection: filters.sortDirection,
    });

    return ResponseHelper.paginated(
        data,
        { ...pagination, total },
        "Lấy thống kê sản phẩm theo danh mục thành công"
    );
};

export const getUserProducts = async (
    username: string,
    req: QueryRequest<ListProductsRequest>
) => {
    try {
        const normalizedUsername = username.toLowerCase();
        const { pagination, filters } = extractListQueryParams<ListProductsRequest>(req.query);

        const { data, total } = await productDb.findAllProducts({
            pageNum: pagination.pageNum,
            pageSize: pagination.pageSize,
            search: filters.search,
            productType: filters.productType,
            categoryId: filters.categoryId,
            startDate: filters.startDate,
            endDate: filters.endDate,
            status: filters.status,
            sortBy: filters.sortBy,
            sortDirection: (filters.sortDirection as any) ?? SORT_DIRECTION.DESC,
        });

        return ResponseHelper.paginated(
            data,
            { ...pagination, total },
            "Lấy danh sách sản phẩm thành công"
        );
    } catch (error) {
        console.error("[ProductService] getUserProducts error:", error);
        throw AppError.internal(
            "GET_USER_PRODUCTS_ERROR",
            "Không thể lấy danh sách sản phẩm"
        );
    }
};

export const getProductsByType = async (
    productType: string,
    req: QueryRequest<ListProductsRequest>
) => {
    try {
        const { pagination, filters } = extractListQueryParams<ListProductsRequest>(req.query);

        const { data, total } = await productDb.findAllProducts({
            pageNum: pagination.pageNum,
            pageSize: pagination.pageSize,
            search: filters.search,
            productType: productType, // Sử dụng productType được truyền vào
            categoryId: filters.categoryId,
            startDate: filters.startDate,
            endDate: filters.endDate,
            status: filters.status,
            sortBy: filters.sortBy,
            sortDirection: (filters.sortDirection as any) ?? SORT_DIRECTION.DESC,
        });

        return ResponseHelper.paginated(
            data,
            { ...pagination, total },
            `Lấy danh sách sản phẩm theo loại ${productType} thành công`
        );
    } catch (error) {
        console.error("[ProductService] getProductsByType error:", error);
        throw AppError.internal(
            "GET_PRODUCTS_BY_TYPE_ERROR",
            "Không thể lấy danh sách sản phẩm theo loại"
        );
    }
}; 

export const getProductsWithUnitPrice = async (
    req: QueryRequest<{
        pageNum?: number;
        pageSize?: number;
        search?: string;
        status?: string;
        applyFor?: string;
        sortBy?: string;
        sortDirection?: "asc" | "desc";
    }>
) => {
    try {
        const { pagination, filters } = extractListQueryParams(req.query);
        const { search, status, applyFor } = filters;

        const { data, total } = await productDb.findAllProductsWithUnitPrice({
            pageNum: pagination.pageNum,
            pageSize: pagination.pageSize,
            search,
            status,
            applyFor,
            sortBy: filters.sortBy,
            sortDirection: filters.sortDirection,
        });

        return ResponseHelper.paginated(
            data,
            { ...pagination, total },
            "Lấy danh sách sản phẩm với giá thành công"
        );
    } catch (error) {
        console.error("[ProductService] getProductsWithUnitPrice error:", error);
        throw AppError.internal(
            "GET_PRODUCTS_WITH_UNIT_PRICE_ERROR",
            "Không thể lấy danh sách sản phẩm với giá"
        );
    }
}; 
