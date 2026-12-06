import { Request } from 'express';

export const getRouteParam = (req: Request, name: string): string => {
  const value = req.params[name];
  if (typeof value !== 'string') {
    throw new Error(`Route parameter "${name}" must be a single string.`);
  }
  return value;
};
