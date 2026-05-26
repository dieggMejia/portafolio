# Motor de Recomendación de Productos

En el e-commerce moderno, mostrar los productos correctos al usuario adecuado es fundamental para aumentar las ventas y mejorar la experiencia de usuario.

## Impacto en el Negocio
- **Aumento del Ticket Promedio (AOV)**: Al sugerir productos complementarios (Cross-sell) durante el checkout.
- **Mejora en la Conversión**: Mostrar productos relevantes en la página principal según el historial del usuario.

## Tecnologías
- `Surprise` o `LightFM` para modelos de recomendación.
- `PyTorch` para generación de embeddings de productos basados en texto o imágenes.
- `FastAPI` para servir las recomendaciones en tiempo real a la plataforma web.

## Enfoque
Sistema híbrido que combina:
1. **Filtrado Colaborativo**: "Usuarios que compraron esto también compraron..." (Matriz Usuario-Item).
2. **Basado en Contenido**: Similitud de atributos del producto (categoría, precio, descripción) para manejar el problema de "arranque en frío" (Cold Start) cuando hay productos nuevos.
