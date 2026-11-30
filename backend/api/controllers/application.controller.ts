import {Request, Response, NextFunction} from 'express';
import {applicationService, UploadedDocuments} from '../services/application.service';
import {createApplicationDto, decisionDto, listQueryDto} from '../dtos/application.dto';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';

export const applicationController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const input = createApplicationDto.parse(req.body);
      const application = await applicationService.create(
        req.auth!.userId,
        input,
        req.files as UploadedDocuments
      );
      res.status(201).json({application});
    } catch (error) {
      next(error);
    }
  },

  async listMine(req: Request, res: Response, next: NextFunction) {
    try {
      const applications = await applicationService.listMine(req.auth!.userId);
      res.status(200).json({applications});
    } catch (error) {
      next(error);
    }
  },

  async withdraw(req: Request, res: Response, next: NextFunction) {
    try {
      await applicationService.withdraw(req.auth!.userId, req.params.id);
      res.status(200).json({message: 'Application withdrawn'});
    } catch (error) {
      next(error);
    }
  },

  async stats(_req: Request, res: Response, next: NextFunction) {
    try {
      res.status(200).json({stats: await applicationService.stats()});
    } catch (error) {
      next(error);
    }
  },

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = listQueryDto.safeParse(req.query);
      if (!parsed.success) {
        throw new ApiError(400, ErrorCodes.VALIDATION_ERROR, 'Invalid filters', parsed.error.flatten());
      }
      res.status(200).json(await applicationService.list(parsed.data));
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      res.status(200).json({application: await applicationService.getById(req.params.id)});
    } catch (error) {
      next(error);
    }
  },

  async decide(req: Request, res: Response, next: NextFunction) {
    try {
      const application = await applicationService.decide(
        req.params.id,
        req.auth!.userId,
        decisionDto.parse(req.body)
      );
      res.status(200).json({application});
    } catch (error) {
      next(error);
    }
  },

  async resendLetter(req: Request, res: Response, next: NextFunction) {
    try {
      res.status(200).json({application: await applicationService.resendLetter(req.params.id)});
    } catch (error) {
      next(error);
    }
  },

  async getFile(req: Request, res: Response, next: NextFunction) {
    try {
      const file = await applicationService.getFile(req.auth!, req.params.id, req.params.fileId);
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${encodeURIComponent(file.originalName)}"`
      );
      res.status(200).send(file.data);
    } catch (error) {
      next(error);
    }
  }
};
