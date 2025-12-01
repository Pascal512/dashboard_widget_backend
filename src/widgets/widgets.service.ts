import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateWidgetDto } from './dto/create-widget.dto';
import { UpdateWidgetDto } from './dto/update-widget.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Widget } from './schemas/widgets.schema';
import { Model, Types } from 'mongoose';

@Injectable()
export class WidgetsService {
  constructor(@InjectModel(Widget.name) private widgetModel: Model<Widget>) { }

  async create(data: Partial<Widget>, userId: string): Promise<Widget> {
    const product = new this.widgetModel({
      ...data,
      createdBy: new Types.ObjectId(userId),
    });
    return product.save();
  }

  async findByUserId(userId: string): Promise<Widget[]> {
    return this.widgetModel
      .find({ userId: userId })
      .populate('userId', 'username email')
      .exec();
  }

  async findAll(): Promise<Widget[]> {
    return this.widgetModel
      .find()
      .populate('userId', 'username email')
      .exec();
  }

  findAllById(userId: String) {
    return `This action returns all widgets`;
  }

  async findOne(id: string): Promise<Widget> {
    const widget = await this.widgetModel
      .findById(id)
      .populate('userId', 'name email')
      .exec();
    if (!widget) throw new NotFoundException('Widget not found');
    return widget;
  }

  async update(id: string, data: Partial<Widget>): Promise<Widget> {
    const updated = await this.widgetModel
      .findByIdAndUpdate(id, data, { new: true })
      .populate('userId', 'username email')
      .exec();
    if (!updated) throw new NotFoundException('Widget not found');
    return updated;
  }

  async delete(id: string): Promise<void> {
    const res = await this.widgetModel.findByIdAndDelete(id).exec();
    if (!res) throw new NotFoundException('Widget not found');
  }
}
