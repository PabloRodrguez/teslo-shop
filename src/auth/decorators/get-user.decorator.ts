import { createParamDecorator, ExecutionContext, InternalServerErrorException } from "@nestjs/common";
import e from "express";

export const GetUser = createParamDecorator(
    (data: string, ctx: ExecutionContext) => {
        //console.log({data});
            const req = ctx.switchToHttp().getRequest();
            const user =  req.user;
            if(!user)
                throw new InternalServerErrorException('User not found - GetUser Decorator');

            return (!data) ? user : user[data] ;

            
    }
)