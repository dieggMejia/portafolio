# Agendamiento de Citas con IA (n8n)

Este proyecto contiene un flujo de trabajo de n8n exportado en formato JSON que demuestra la orquestación de un proceso de agendamiento de citas integrado con Inteligencia Artificial.

## Componentes del Flujo

1. **Webhook de Recepción**: Recibe solicitudes entrantes (ej. desde un chatbot o formulario).
2. **Extracción de Entidades con IA (OpenAI)**: Analiza el texto libre utilizando un LLM para extraer la intención, el nombre del usuario, la fecha y la hora solicitada.
3. **Google Calendar**: Crea el evento en el calendario comprobando disponibilidad.
4. **Notificación por Email**: Envía una confirmación al usuario de manera automática.

## Cómo usar
Importa el archivo `agendamiento_workflow.json` directamente en tu instancia de n8n. Necesitarás configurar tus propias credenciales para OpenAI y Google Calendar.
