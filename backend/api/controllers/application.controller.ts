import {Request, Response, NextFunction} from 'express';
import {applicationService, UploadedDocuments} from '../services/application.service';
import {createApplicationDto} from '../dtos/application.dto';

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
