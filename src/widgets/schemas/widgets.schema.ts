import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as mongoose from 'mongoose';

@Schema({timestamps: true})
export class Widget {

@Prop({required: true})
type: String

@Prop({required: true})
userId: mongoose.Types.ObjectId

@Prop({type: Object, default: {}})
config: Record<string, any>

@Prop({type: Object, default: {}})
position: Record<string, any>
}

export const WidgetSchema = SchemaFactory.createForClass(Widget)
