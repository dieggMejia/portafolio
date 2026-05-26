# Dashboard de Análisis de Sentimiento (NLP)

Las reseñas de clientes en redes sociales y tiendas de aplicaciones contienen información vital, pero es imposible leerlas todas manualmente. Este proyecto aplica Procesamiento de Lenguaje Natural (NLP) para automatizar este análisis.

## Impacto en el Negocio
- **Monitoreo de Marca**: Permite conocer la percepción pública de la empresa en tiempo real.
- **Detección temprana de problemas**: Si una nueva actualización de producto genera reseñas negativas, el sistema lanza una alerta.

## Tecnologías
- `Hugging Face Transformers` para modelos pre-entrenados de análisis de sentimiento multilingüe.
- `Streamlit` para la visualización del dashboard.
- `Spacy` y `NLTK` para la limpieza y tokenización.

## Características
1. Clasificación automática (Positivo, Neutro, Negativo).
2. Extracción de entidades y palabras clave más repetidas en quejas.
3. Dashboard interactivo con métricas de salud del producto a lo largo del tiempo.
