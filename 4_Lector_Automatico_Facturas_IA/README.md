# Extracción Automática de Facturas (OCR + LLM)

La entrada manual de datos desde facturas físicas o en PDF al sistema contable es un proceso lento y propenso a errores humanos. Este proyecto automatiza completamente este flujo.

## Impacto en el Negocio
- **Ahorro de Tiempo**: Transforma horas de trabajo administrativo en un proceso de segundos.
- **Reducción de Errores**: Disminuye las discrepancias contables por errores de tipeo.

## Tecnologías
- `Tesseract OCR` / `EasyOCR` para la extracción del texto de las imágenes.
- `OpenAI GPT-4` o Modelos Locales (Llama 3) para estructurar el texto extraído en formato JSON estandarizado.
- `PyPDF2` y `Pillow` para el manejo de archivos.

## Flujo del Pipeline
1. Ingesta de Factura (PDF/JPG).
2. Pre-procesamiento de imagen (mejora de contraste).
3. Extracción de texto bruto (OCR).
4. Parseo semántico con LLM (extracción de RUC, Fecha, Monto Total, Ítems).
5. Exportación a JSON/CSV.
