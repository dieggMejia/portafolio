# Predicción de Fuga de Clientes (Churn Prediction)

Este proyecto busca resolver uno de los problemas más costosos para cualquier empresa de servicios: la pérdida de clientes (Churn). Identificar a tiempo qué clientes tienen mayor probabilidad de cancelar sus suscripciones permite tomar acciones de retención proactivas.

## Impacto en el Negocio
- **Reducción del Costo de Adquisición de Clientes (CAC)**: Retener un cliente cuesta 5 veces menos que adquirir uno nuevo.
- **Acciones dirigidas**: Permite al equipo de marketing ofrecer descuentos o incentivos solo a los clientes con alta probabilidad de fuga.

## Tecnologías
- `pandas` y `scikit-learn` para el procesamiento y modelado de datos.
- `XGBoost` como algoritmo principal (Machine Learning).
- `MLflow` para el seguimiento de experimentos.

## Enfoque
1. **Análisis Exploratorio**: Identificación de variables críticas (uso del producto, quejas recientes, tenure).
2. **Feature Engineering**: Creación de nuevas variables temporales.
3. **Modelado**: Entrenamiento de un modelo clasificador. Se priorizó el **Recall** para asegurar capturar la mayor cantidad posible de clientes en riesgo.
