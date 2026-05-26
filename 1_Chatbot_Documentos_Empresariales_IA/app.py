import os
from langchain_community.document_loaders import TextLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_openai import OpenAIEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_openai import ChatOpenAI
from langchain.chains import create_retrieval_chain
from langchain.chains.combine_documents import create_stuff_documents_chain
from langchain_core.prompts import ChatPromptTemplate

def initialize_rag_system(file_path):
    # 1. Cargar el documento
    loader = TextLoader(file_path, encoding='utf-8')
    docs = loader.load()

    # 2. Dividir en chunks
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
    splits = text_splitter.split_documents(docs)

    # 3. Crear Embeddings y Vector Store
    vectorstore = Chroma.from_documents(documents=splits, embedding=OpenAIEmbeddings())
    retriever = vectorstore.as_retriever(search_kwargs={"k": 3})

    # 4. Configurar el LLM y el Prompt
    llm = ChatOpenAI(model="gpt-3.5-turbo", temperature=0)
    
    system_prompt = (
        "Eres un Especialista de Inteligencia Artificial respondiendo preguntas. "
        "Usa los siguientes fragmentos de contexto recuperado para responder la pregunta. "
        "Si no sabes la respuesta, di que no lo sabes. Usa un máximo de tres oraciones.\n\n"
        "{context}"
    )

    prompt = ChatPromptTemplate.from_messages([
        ("system", system_prompt),
        ("human", "{input}"),
    ])

    # 5. Crear la cadena RAG
    question_answer_chain = create_stuff_documents_chain(llm, prompt)
    rag_chain = create_retrieval_chain(retriever, question_answer_chain)
    
    return rag_chain

if __name__ == "__main__":
    print("Iniciando Sistema RAG de Demostración...")
    # Asegúrate de tener OPENAI_API_KEY en tus variables de entorno
    # rag_system = initialize_rag_system("knowledge_base.txt")
    # response = rag_system.invoke({"input": "¿Qué experiencia tienes implementando IA?"})
    # print(response["answer"])
    print("Sistema listo para interactuar con la base de conocimiento.")
