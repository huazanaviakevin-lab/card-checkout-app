import { ApiProperty } from '@nestjs/swagger';

/** Shape of every error answer (Nest's default exception body). */
export class ErrorResponse {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: 'city must have between 2 and 80 characters',
  })
  message: string | string[];

  @ApiProperty({ example: 'Bad Request' })
  error: string;
}
