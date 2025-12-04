import {
  AssignFunctionToRoleRequest,
  RoleInfo,
  UpdateRoleFunctionRequest,
} from "../types/request/roleFunction";
import { AppError } from "../utils/AppError";
import { PERMISSION_TYPES, STATUS } from "../constant";
import {
  AuthenticatedRequest,
  AuthWithParams,
  BodyRequest,
  ParamsRequest,
} from "../types/request";
import {
  GetFunctionsByUserResponse,
  GetFunctionsByRoleResponse,
  GetAvailableFunctionsForRoleResponse,
  AssignFunctionResponse,
  UpdateRoleFunctionResponse,
  DeleteRoleFunctionResponse,
  RoleFunctionTreeNode,
  FunctionBuilderNode,
  RoleFunctionDB,
  Function,
  RoleFunctionResponse,
  GetRoleFunctionsByRoleAndLevelResponse,
} from "../types/response";
import { roleDb, functionDb, userDb, roleFunctionDb, userRoleDb } from "../db";
import { ResponseHelper } from "../utils/response";
import { convertBigIntToString } from "../utils/bigint";

async function ensureRoleExists(roleId: string) {
  const role = await roleDb.findRoleById(roleId);
  if (!role) throw AppError.notFound("Role not found");
  return role;
}

async function ensureFunctionExists(functionIds: string[] | string) {
  const fn = await functionDb.findFunctionsByIds(functionIds);
  if (!fn) throw AppError.notFound("Function not found");
  return fn;
}

async function ensureUserExists(userId: string) {
  const user = await userDb.findById(userId);
  if (!user) throw AppError.notFound("User not found");
  return user;
}

/**
 * Convert builder tree to array structure
 */
function convertBuilderTreeToRoleArray(
  node: FunctionBuilderNode
): RoleFunctionTreeNode[] {
  if (!node.children) return [];

  const result: RoleFunctionTreeNode[] = [];
  for (const [key, child] of Object.entries(node.children)) {
    const nodeData: RoleFunctionTreeNode = {};

    if (child.function) nodeData.function = child.function;
    if (child.role_function) nodeData.role_function = child.role_function;
    if (child.children)
      nodeData.children = convertBuilderTreeToRecord(child.children);

    result.push(nodeData);
  }

  return result;
}

/**
 * Convert children object to array
 */
function convertBuilderTreeToRecord(children: {
  [key: string]: FunctionBuilderNode;
}): RoleFunctionTreeNode[] {
  const result: RoleFunctionTreeNode[] = [];
  for (const [key, child] of Object.entries(children)) {
    const node: RoleFunctionTreeNode = {};
    if (child.function) node.function = child.function;
    if (child.role_function) node.role_function = child.role_function;
    if (child.children)
      node.children = convertBuilderTreeToRecord(child.children);
    result.push(node);
  }
  return result;
}

/**
 * Build tree structure for functions
 */
async function buildFunctionTree(
  roleFunctions: RoleFunctionDB[],
  functionInfos: Function[],
  includeRoleFunction: boolean = false
): Promise<FunctionBuilderNode> {
  const tree: FunctionBuilderNode = {};

  for (const rf of roleFunctions) {
    const currentId = rf.FunctionId;
    let currentNode = tree;

    const ancestors = await functionDb.getAncestorFunctionIds(currentId);

    for (const ancestorId of ancestors.reverse()) {
      const key = ancestorId.toString();
      if (!currentNode.children) currentNode.children = {};

      let ancestorFn = functionInfos.find((fn) => fn.id.toString() === key);
      if (!ancestorFn) {
        ancestorFn = (await functionDb.findFunctionById(key)) ?? undefined;
      }

      if (!currentNode.children[key]) {
        currentNode.children[key] = {
          function: ancestorFn,
        };
      }

      currentNode = currentNode.children[key];
    }

    // Build leaf node
    const leafKey = currentId.toString();
    if (!currentNode.children) currentNode.children = {};

    const fn = functionInfos.find((fn) => fn.id.toString() === leafKey);

    if (includeRoleFunction) {
      currentNode.children[leafKey] = {
        role_function: {
          id: rf.Id.toString(),
          functionId: rf.FunctionId.toString(),
          tableName: rf.TableName,
          create: rf.Create,
          read: rf.Read,
          update: rf.Update,
          delete: rf.Delete,
          status: rf.Status,
          functionName: fn?.name ?? "",
          functionCode: fn?.code ?? "",
          level: fn?.level,
          parentId: fn?.pid?.toString(),
        },
      };
    } else {
      currentNode.children[leafKey] = {
        function: fn,
      };
    }
  }

  return tree;
}

export const getFunctionsByUser = async (
  req: ParamsRequest<{ id: string }>
): Promise<GetFunctionsByUserResponse> => {
  const userId = req.params.id;
  await ensureUserExists(userId);

  const userRoles = await roleDb.findAllRoleByUser(userId);
  const roleIds = userRoles.map((r: { RoleId: bigint }) => r.RoleId);
  if (roleIds.length === 0)
    return ResponseHelper.success([], "No roles assigned to user");

  const allRoleFunctions = (
    await roleFunctionDb.findActiveRoleFunctionsByRoleIds(roleIds)
  ).flat();
  if (allRoleFunctions.length === 0)
    return ResponseHelper.success([], "No functions assigned to user roles");

  const functionIds = [...new Set(allRoleFunctions.map((rf) => rf.FunctionId))];
  const functionInfos = await functionDb.findActiveFunctionsByIds(functionIds);

  const tree = await buildFunctionTree(allRoleFunctions, functionInfos, true);
  const data = convertBuilderTreeToRoleArray(tree);

  return ResponseHelper.success(
    convertBigIntToString(data),
    "Fetched functions by user successfully"
  );
};

export const getFunctionsByRole = async (
  req: AuthenticatedRequest<{ id: string }, {}, { status: string }>
): Promise<GetFunctionsByRoleResponse> => {
  const status = req.query.status ?? STATUS.ACTIVE;
  const roleId = req.params.id;
  const role = await ensureRoleExists(roleId);
  const roleInfo: RoleInfo = {
    Id: role.id.toString(),
    Name: role.name ?? "",
    Description: role.description,
    Status: role.status ?? "",
  };

  const validStatuses = Object.values(STATUS);
  if (!validStatuses.includes(status)) {
    throw AppError.validation("Invalid status value");
  }
  if (status === STATUS.DELETED) {
    return ResponseHelper.success(
      {
        roleInfo: convertBigIntToString(roleInfo),
        functionTree: [],
      },
      "Role is deleted"
    );
  }

  const roleFunctions = await roleFunctionDb.getRoleFunctionDetailsByRoleId(
    BigInt(roleId),
    status
  );
  if (roleFunctions.length === 0)
    return ResponseHelper.success(
      {
        roleInfo: convertBigIntToString(roleInfo),
        functionTree: [],
      },
      "No functions assigned to this role"
    );

  const functionIds = roleFunctions.map(
    (rf: { FunctionId: bigint }) => rf.FunctionId
  );
  const functionInfos = await functionDb.findActiveFunctionsByIds(functionIds);

  const tree = await buildFunctionTree(roleFunctions, functionInfos, true);
  const data = convertBuilderTreeToRoleArray(tree);

  return ResponseHelper.success(
    {
      roleInfo: convertBigIntToString(roleInfo),
      functionTree: convertBigIntToString(data),
    },
    "Fetched functions by role successfully"
  );
};

export const getUnassignedLeafFunctionsByRole = async (
  req: BodyRequest<{ id: string }>
): Promise<GetAvailableFunctionsForRoleResponse> => {
  const roleId = req.params.id;
  await ensureRoleExists(roleId);

  const allFunctions = await functionDb.findAllActiveFunctions();
  const assignedFunctions = await roleFunctionDb.getRoleFunctionDetailsByRoleId(
    BigInt(roleId),
    STATUS.ACTIVE
  );
  const assignedSet = new Set(
    assignedFunctions.map((f: { FunctionId: bigint }) =>
      f.FunctionId.toString()
    )
  );

  const nonLeafSet = new Set(
    allFunctions.filter((f) => f.pid).map((f) => f.pid!.toString())
  );

  const unassignedLeafs = allFunctions.filter(
    (f) => !nonLeafSet.has(f.id.toString()) && !assignedSet.has(f.id.toString())
  );

  const tree: FunctionBuilderNode = {};

  for (const fn of unassignedLeafs) {
    let currentId = BigInt(fn.id);
    let currentNode = tree;

    const ancestors = await functionDb.getAncestorFunctionIds(currentId);
    for (const ancestorId of ancestors.reverse()) {
      const key = ancestorId.toString();
      if (!currentNode.children) currentNode.children = {};
      if (!currentNode.children[key]) {
        const ancestorFn = allFunctions.find((f) => f.id.toString() === key);
        currentNode.children[key] = {
          function: ancestorFn,
        };
      }
      currentNode = currentNode.children[key];
    }

    const leafKey = fn.id.toString();
    if (!currentNode.children) currentNode.children = {};
    currentNode.children[leafKey] = {
      function: fn,
    };
  }

  const data = convertBuilderTreeToRoleArray(tree);

  return ResponseHelper.success(
    convertBigIntToString(data),
    "Fetched unassigned leaf functions successfully"
  );
};

export const assignFunctionToRole = async (
  req: AuthenticatedRequest<{ id: string }, AssignFunctionToRoleRequest[]>
): Promise<AssignFunctionResponse> => {
  const roleId = BigInt(req.params.id);
  const functionIds = req.body.map((dto) => dto.functionId as string);
  const userName = req.user.name;
  const dtos = req.body;
  const status = STATUS.ACTIVE;

  await ensureRoleExists(roleId.toString());
  await ensureFunctionExists(functionIds);

  for (const id of functionIds) {
    await ensureLeafFunction(BigInt(id));
  }

  const roleFunctionsResponse = [] as RoleFunctionResponse[];
  for (const item of dtos) {
    const existing = await roleFunctionDb.findRoleFunctionByRoleAndFunction(
      roleId.toString(),
      item.functionId
    );

    let roleFunction: RoleFunctionResponse;
    if (existing) {
      roleFunction = await updateExistingRoleFunction(
        existing.Id,
        item,
        userName,
        status
      );
    } else {
      roleFunction = await createNewRoleFunction(
        roleId,
        BigInt(item.functionId),
        item,
        userName,
        status
      );
    }
    roleFunctionsResponse.push(roleFunction);
  }

  return ResponseHelper.success(
    convertBigIntToString(roleFunctionsResponse),
    "Thêm các chức năng vào vai trò thành công"
  );
};

async function ensureLeafFunction(functionId: bigint): Promise<void> {
  const isLeaf = await functionDb.isLeafFunction(functionId);
  if (!isLeaf) {
    throw AppError.validation("This function is not a leaf node");
  }
}

async function updateExistingRoleFunction(
  id: bigint,
  dto: AssignFunctionToRoleRequest,
  modifiedBy: string,
  status: string
): Promise<RoleFunctionResponse> {          
  const functionInfo = await functionDb.findFunctionById(dto.functionId);
  
  const updated = await roleFunctionDb.updateRoleFunctionById(id, {
    Create: dto.create,
    Read: dto.read,
    Update: dto.update,
    Delete: dto.delete,
    Status: status,
    TableName: functionInfo?.name || "",
    ModifiedBy: modifiedBy,
    ModifiedOn: new Date(),
  });

  return {
    id: updated.Id.toString(),
    functionId: updated.FunctionId.toString(),
    tableName: updated.TableName,
    create: updated.Create,
    read: updated.Read,
    update: updated.Update,
    delete: updated.Delete,
    status: updated.Status,
    functionName: functionInfo?.name || null,
    functionCode: functionInfo?.code || null,
  };
}

async function createNewRoleFunction(
  roleId: bigint,
  functionId: bigint,
  dto: AssignFunctionToRoleRequest,
  userName: string,
  status: string
): Promise<RoleFunctionResponse> {
  const created = await roleFunctionDb.createRoleFunction({
    roleId,
    functionId,
    tableName: null,
    create: dto.create,
    read: dto.read,
    update: dto.update,
    delete: dto.delete,
    userName,
    status,
  });

  return created;
}

export const updateRoleFunction = async (
  req: AuthenticatedRequest<{ id: string }, UpdateRoleFunctionRequest>
): Promise<UpdateRoleFunctionResponse> => {
  const dto = req.body;
  const userName = req.user?.name;
  const roleId = req.params.id;

  if (dto.status && !Object.values(STATUS).includes(dto.status)) {
    throw AppError.validation(
      `Status must be one of: ${Object.values(STATUS).join(", ")}`
    );
  }

  await ensureRoleExists(roleId);
  await ensureFunctionExists(dto.functionId);

  const isLeafFunction = await functionDb.isLeafFunction(
    BigInt(dto.functionId)
  );
  if (!isLeafFunction) {
    throw AppError.validation("This function is not leaf");
  }

  const existing = await roleFunctionDb.findRoleFunctionByRoleAndFunction(
    roleId,
    dto.functionId
  );
  if (!existing) throw AppError.notFound("Role-Function mapping not found");

  if (
    existing.Create === dto.create &&
    existing.Read === dto.read &&
    existing.Update === dto.update &&
    existing.Delete === dto.delete &&
    existing.Status === (dto.status ?? STATUS.ACTIVE)
  ) {
    return ResponseHelper.success(null, "No changes detected");
  }

  await roleFunctionDb.updateRoleFunctionById(existing.Id, {
    Create: dto.create,
    Read: dto.read,
    Update: dto.update,
    Delete: dto.delete,
    Status: dto.status ?? STATUS.ACTIVE,
    ModifiedBy: userName,
    ModifiedOn: new Date(),
  });
  return ResponseHelper.success(null, "Updated role-function successfully");
};

export const removeFunctionFromRole = async (
  req: AuthWithParams<{ id: string }>
): Promise<DeleteRoleFunctionResponse> => {
  const roleFunctionId = req.params.id;
  const userName = req.user.name;
  await roleFunctionDb.deleteRoleFunction(BigInt(roleFunctionId), userName!);
  return ResponseHelper.success(
    null,
    "Removed function from role successfully"
  );
};

export const hasPermission = async (
  userId: string,
  functionCode: string,
  permissionType:
    | typeof PERMISSION_TYPES.CREATE
    | typeof PERMISSION_TYPES.READ
    | typeof PERMISSION_TYPES.UPDATE
    | typeof PERMISSION_TYPES.DELETE
): Promise<boolean> => {
  const userRoles = await userRoleDb.findActiveRolesByUserId(userId);
  if (userRoles.length === 0) return false;

  const functionData = await functionDb.findActiveFunctionByCode(functionCode);
  if (!functionData) return false;

  const roleIds = userRoles.map((r: { RoleId: bigint }) => r.RoleId);
  const permission = await roleFunctionDb.findPermission(
    roleIds,
    BigInt(functionData.id)
  );
  if (!permission) return false;

  switch (permissionType) {
    case PERMISSION_TYPES.CREATE:
      return permission.Create ?? false;
    case PERMISSION_TYPES.READ:
      return permission.Read ?? false;
    case PERMISSION_TYPES.UPDATE:
      return permission.Update ?? false;
    case PERMISSION_TYPES.DELETE:
      return permission.Delete ?? false;
    default:
      return false;
  }
};

export const getRoleFunctionsByRoleAndLevel = async (
    req: AuthenticatedRequest<{ id: string }, {}, { level?: string, functionId: string, status?: string }>
  ): Promise<GetRoleFunctionsByRoleAndLevelResponse> => {
    const roleId = req.params.id;
    const level = req.query.level;
    const functionId = req.query.functionId;
    const status = req.query.status;
    
    if (!level && !functionId) {
      throw AppError.validation("Either level or function_id must be provided");
    }
    
    if (level && functionId) {
      throw AppError.validation("Cannot provide both level and function_id");
    }
    
    const roleFunctions = await roleFunctionDb.getRoleFunctionsByRoleAndLevel(
      BigInt(roleId),
      level ? parseInt(level) : undefined,
      functionId ? BigInt(functionId) : undefined,
      status
    );
   
    return ResponseHelper.success(roleFunctions, "Fetched role functions by role and level successfully");
  };
