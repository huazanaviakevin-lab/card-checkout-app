import { env } from '../../shared/config/env';

export const productImageUrl = (productId: string): string =>
  `${env.apiUrl}/products/${productId}/image`;
