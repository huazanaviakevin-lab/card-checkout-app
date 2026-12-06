import { ProductProps } from '../../../domain/product/product';

export interface ProductSeed extends ProductProps {
  imageFile: string;
}

/**
 * Dummy products loaded into the database. The ids are fixed so running
 * the seed twice never creates duplicates.
 * Prices are in Colombian pesos (COP): 189900 = $189.900.
 * imageFile is read from ./images and stored in the database as base64.
 */
export const PRODUCTS_SEED: ProductSeed[] = [
  {
    id: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f',
    name: 'Audífonos inalámbricos',
    description:
      'Audífonos over-ear con Bluetooth 5.3, cancelación de ruido y hasta 30 horas de batería.',
    price: 189900,
    stock: 15,
    imageFile: 'headphones.webp',
  },
  {
    id: '0b9d6c1a-2e3f-4a5b-8c7d-6e5f4a3b2c1d',
    name: 'Reloj inteligente',
    description:
      'Smartwatch con monitor de ritmo cardiaco, GPS y resistencia al agua hasta 50 metros.',
    price: 349900,
    stock: 8,
    imageFile: 'smartwatch.webp',
  },
  {
    id: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
    name: 'Teclado mecánico',
    description:
      'Teclado mecánico compacto 75 % con switches táctiles e iluminación RGB.',
    price: 259900,
    stock: 12,
    imageFile: 'keyboard.webp',
  },
  {
    id: '9e8d7c6b-5a4f-4e3d-9c2b-1a0f9e8d7c6b',
    name: 'Parlante Bluetooth',
    description:
      'Parlante portátil resistente al agua (IP67) con 20 horas de reproducción.',
    price: 129900,
    stock: 20,
    imageFile: 'speaker.webp',
  },
  {
    id: '5f6e7d8c-9b0a-4f1e-8d2c-3b4a5f6e7d8c',
    name: 'Mouse inalámbrico',
    description:
      'Mouse ergonómico recargable con sensor de 4000 DPI y conexión dual (USB y Bluetooth).',
    price: 79900,
    stock: 25,
    imageFile: 'mouse.webp',
  },
];
