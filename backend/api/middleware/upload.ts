import multer from 'multer';
import {Request, Response, NextFunction} from 'express';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {ALLOWED_MIME, DOCUMENT_KINDS, MAX_FILE_BYTES} from '../constants/enrollment';

// shortcut: trusts the client-sent MIME type, sniff magic bytes if uploads become untrusted at scale
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {fileSize: MAX_FILE_BYTES, files: DOCUMENT_KINDS.length},
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.includes(file.mimetype)) return cb(null, true);
    cb(new ApiError(400, ErrorCodes.INVALID_FILE, 'Only JPG, PNG or PDF files are allowed'));
  }
}).fields(DOCUMENT_KINDS.map(name => ({name, maxCount: 1})));

export function uploadDocuments(req: Request, res: Response, next: NextFunction) {
  upload(req, res, err => {
    if (!err) return next();
    if (err instanceof ApiError) return next(err);
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new ApiError(400, ErrorCodes.FILE_TOO_LARGE, 'Each file must be 1 MB or smaller'));
      }
      return next(new ApiError(400, ErrorCodes.INVALID_FILE, err.message));
    }
    return next(err);
  });
}
