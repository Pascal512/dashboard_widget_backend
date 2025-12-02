import { Controller, Post, Body, Get, Param, UseGuards } from '@nestjs/common';
import { UserService } from './users.service';
import { RegisterDto } from '../auth/dto/register.dto';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/enums/role.enum';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    const user = await this.userService.createLocalUser(dto);
    const { password, ...result } = user;
    return result;
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.ADMIN)
  @Get()
  async findAll() {
    return this.userService.findAll();
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.ADMIN)
  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.userService.findById(id);
  }
}
