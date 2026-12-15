import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";

export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) throw new ApiError(401, "Please sign in to continue.");
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: "grocerflow-api", audience: "grocerflow-web" });
    } catch {
      throw new ApiError(401, "Your session has expired. Please sign in again.");
    }
    const user = await User.findById(payload.sub).select("name email phone role active mustChangePassword isPrimarySuperAdmin");
    if (!user || !user.active) throw new ApiError(401, "This account is unavailable. Contact an administrator.");
    req.user = user;
    req.authToken = token;
    next();
  } catch (error) {
    next(error);
  }
}

export function allowRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return next(new ApiError(403, "You do not have permission to perform this action."));
    next();
  };
}

export function blockForcedPasswordChange(req, _res, next) {
  if (req.user?.mustChangePassword && !req.path.endsWith("/auth/change-password")) {
    return next(new ApiError(403, "Change your temporary password before using the workspace.", { code: "PASSWORD_CHANGE_REQUIRED" }));
  }
  next();
}
