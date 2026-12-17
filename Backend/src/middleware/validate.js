import AppError from "../utils/AppError.js";

export const validate = (schema, source = "body") => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
    return next(new AppError(details[0]?.message || "Validation failed", 400, details));
  }
  if (source === "query") {
    req.validatedQuery = result.data;
  } else {
    req[source] = result.data;
  }
  next();
};
