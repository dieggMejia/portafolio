import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, X, Minimize2, Calendar } from 'lucide-react';

const STEPS = {
    NAME: 0,
    AREA: 1,
    REASON: 2,
    DATE_TIME: 3,
    DONE: 4
};

const BOT_AVATAR = "https://ui-avatars.com/api/?name=Agenda&background=0f172a&color=fff";

export default function ChatAssistant({ onClose }) {
    const [messages, setMessages] = useState([
        {
            id: 1,
            sender: 'bot',
            text: '¡Hola! Bienvenido. Soy el Asistente de Agenda Presencial. Estoy aquí para coordinar tu visita física con el Jefe. Para comenzar, por favor indícame tu nombre completo.'
        }
    ]);
    const [input, setInput] = useState('');
    const [step, setStep] = useState(STEPS.NAME);
    const [data, setData] = useState({ name: '', area: '', reason: '', dateTime: '' });
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(scrollToBottom, [messages]);

    const handleSend = (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        // Add User Message
        const userMsg = { id: Date.now(), sender: 'user', text: input };
        setMessages(prev => [...prev, userMsg]);

        // Process Verification/Response
        setTimeout(() => {
            processInput(input);
        }, 800);

        setInput('');
    };

    const processInput = (userInput) => {
        if (step === STEPS.NAME) {
            setData(prev => ({ ...prev, name: userInput }));
            setStep(STEPS.AREA);
            addBotMessage(`Gracias ${userInput}. ¿A qué Área o Departamento perteneces?`);

        } else if (step === STEPS.AREA) {
            setData(prev => ({ ...prev, area: userInput }));
            setStep(STEPS.REASON);
            addBotMessage("Entendido. ¿Cuál es el motivo de tu visita presencial?");

        } else if (step === STEPS.REASON) {
            setData(prev => ({ ...prev, reason: userInput }));
            setStep(STEPS.DATE_TIME);
            addBotMessage("Bien. ¿Qué fecha y hora sugieres para la cita? (Ten en cuenta que está sujeta a la disponibilidad de la agenda física del Jefe).");

        } else if (step === STEPS.DATE_TIME) {
            const finalData = { ...data, dateTime: userInput };
            setData(finalData);
            setStep(STEPS.DONE);

            const summary = `He registrado tu solicitud de visita.\n\nPor favor, preséntate en la recepción 5 minutos antes de la hora acordada.\n\nTu cita ha sido enviada al Dashboard del Jefe para su aprobación final.`;
            addBotMessage(summary);

        } else {
            addBotMessage("Tu solicitud ya está en proceso. Te notificaremos cualquier cambio.");
        }
    };

    const addBotMessage = (text) => {
        setMessages(prev => [...prev, { id: Date.now() + 1, sender: 'bot', text }]);
    };

    return (
        <div className="chat-window animate-fade-in">
            <div className="chat-header" style={{ background: '#1e293b' }}> {/* Darker institutional header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ position: 'relative' }}>
                        <img src={BOT_AVATAR} alt="Bot" style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
                        <span className="status-dot green" style={{ position: 'absolute', bottom: 0, right: 0, border: '2px solid white' }}></span>
                    </div>
                    <div>
                        <h4 style={{ margin: 0, fontSize: '0.95rem' }}>Agenda Presencial</h4>
                        <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>Oficina Principal</div>
                    </div>
                </div>
                <button onClick={onClose} className="btn-icon">
                    <X size={20} color="white" />
                </button>
            </div>

            <div className="chat-body">
                {messages.map(msg => (
                    <div key={msg.id} className={`message ${msg.sender === 'user' ? 'user' : 'bot'}`}>
                        <div className="bubble">
                            {msg.text.split('\n').map((line, i) => (
                                <div key={i}>{line}</div>
                            ))}
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className="chat-footer">
                <input
                    type="text"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder={step === STEPS.DONE ? "Solicitud finalizada" : "Escribe tu respuesta..."}
                    disabled={step === STEPS.DONE}
                />
                <button type="submit" disabled={step === STEPS.DONE || !input.trim()}>
                    <Send size={18} />
                </button>
            </form>
        </div>
    );
}
