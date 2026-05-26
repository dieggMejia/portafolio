# Sistema de QA sobre Documentos con RAG

Este proyecto demuestra la implementación de un sistema de Retrieval-Augmented Generation (RAG) para responder preguntas sobre documentos específicos, una habilidad fundamental para un **Especialista de Inteligencia Artificial**.

## Tecnologías Utilizadas
- **LangChain**: Orquestación del flujo del LLM.
- **OpenAI (GPT-3.5-turbo & Embeddings)**: Modelo de lenguaje principal y modelo de representación vectorial.
- **ChromaDB**: Base de datos vectorial para el almacenamiento y búsqueda de embeddings.
- **Python**: Lenguaje principal de desarrollo.

## Arquitectura
1. **Ingesta de Documentos**: Se carga el documento base (ej. `knowledge_base.txt`).
2. **Chunking**: Se divide el documento en fragmentos más pequeños para procesarlos eficientemente sin exceder el contexto del LLM.
3. **Embeddings & Vector Store**: Se convierten los fragmentos a vectores y se almacenan en ChromaDB.
4. **Retrieval**: Dada una pregunta del usuario, se buscan los fragmentos más relevantes en la base de datos vectorial mediante búsqueda semántica.
5. **Generación**: Se inyecta el contexto recuperado junto con la pregunta original en un prompt para GPT-3.5-turbo, obteniendo una respuesta precisa y fundamentada.

## Cómo Ejecutar
1. Instalar dependencias: `pip install langchain langchain-openai langchain-community chromadb`
2. Configurar clave de API: `set OPENAI_API_KEY=tu_clave_aqui`
3. Ejecutar el script: `python app.py`
