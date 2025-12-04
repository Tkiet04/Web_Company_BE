import * as userSessionService from "../services/userSession.service";
import { Response } from "express";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import { AuthenticatedRequest, AuthOnlyRequest, AuthWithBody } from "../types/request";
import { RevokeAllSessionsResponse } from "../types/response/userSession";
import { DEFAULT_PAGINATION } from "../constant";

export const revokeAllSessionsController = catchAsyncErrorWithCode(
    async (
        req: AuthenticatedRequest,
        res: Response<RevokeAllSessionsResponse>
    ) => {
        const result = await userSessionService.revokeAllSessions(req);
        res.status(result.statusCode).json(result);
    },
    "UPDATE_ERROR"
);

export const getAllUsersWithSessionCountController = catchAsyncErrorWithCode(
    async (req: AuthenticatedRequest, res: Response) => {
        const pageNum = Math.max(1, parseInt(req.query.pageNum as string, 10) || 1);
        const pageSize = Math.min(
            100,
            parseInt(req.query.pageSize as string, 10) || 20
        );
        const search = ((req.query.search as string) ?? "").trim();
        const statuses = ((req.query.statuses as string) ?? "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        const sortBy = (req.query.sortBy as string)?.trim() || "CreatedOn";
        const sortOrder = (req.query.sortOrder as string)?.toLowerCase() === "asc" ? "asc" : "desc";

        const result = await userSessionService.getAllUsersWithSessionCount({
            pageNum,
            pageSize,
            search,
            statuses,
            sortBy,
            sortOrder,
        });

        res.status(result.statusCode).json(result);
    },
    "GET_ERROR"
);

export const getUserSessionsByUserIdController = catchAsyncErrorWithCode(
    async (req: AuthenticatedRequest, res: Response) => {
        const { userId } = req.params;
        const pageNum = parseInt(req.query.pageNum as string) || 1;
        const pageSize = parseInt(req.query.pageSize as string) || 10;
        const statuses = (req.query.statuses as string | undefined)
            ?.split(",")
            .filter(Boolean);

        const sortBy = (req.query.sortBy as string)?.toLowerCase() === "deviceType"
            ? "deviceType"
            : DEFAULT_PAGINATION.sortBy;
        const sortOrder = (req.query.sortOrder as string)?.toLowerCase() === DEFAULT_PAGINATION.sortDirectionAsc
            ? DEFAULT_PAGINATION.sortDirectionDesc
            : DEFAULT_PAGINATION.sortDirectionAsc;

        const result = await userSessionService.getUserSessionsByUserId(
            userId,
            pageNum,
            pageSize,
            statuses,
            sortBy,
            sortOrder
        );
        res.status(result.statusCode).json(result);
    },
    "GET_ERROR"
);

export const revokeSessionByIdController = catchAsyncErrorWithCode(
    async (req: AuthenticatedRequest, res: Response) => {
        const { sessionId } = req.params;
        const result = await userSessionService.revokeSessionById(sessionId);
        res.status(result.statusCode).json(result);
    },
    "UPDATE_ERROR"
);


export const getAllUserDevices = catchAsyncErrorWithCode(
    async (req: AuthOnlyRequest, res: Response) => {
        const result = await userSessionService.listAllUserDevices(req);
        res.status(result.statusCode).json(result);
    },
    "DEVICE_LIST_ERROR"
);

export const revokeSessionWith2FA = catchAsyncErrorWithCode(
    async (req: AuthWithBody<any>, res: Response) => {
        const result = await userSessionService.revokeSessionWith2FA(req);
        res.status(result.statusCode).json(result);
    },
    "SESSION_REVOKE_2FA_ERROR"
)