import { useEffect, useRef } from 'react';

export default function TicketPrestamo({ cip, studentName, career, itemType, inventoryCode, fecha, onPrintDone }) {
    const hasPrinted = useRef(false);

    useEffect(() => {
        if (hasPrinted.current) return;
        hasPrinted.current = true;

        // Small delay to let the DOM render the ticket fully
        const timer = setTimeout(() => {
            window.print();

            // After print dialog closes, notify parent
            const afterPrint = () => {
                if (onPrintDone) onPrintDone();
            };

            // Use onafterprint if available, otherwise use timeout fallback
            if ('onafterprint' in window) {
                window.addEventListener('afterprint', afterPrint, { once: true });
            } else {
                setTimeout(afterPrint, 1000);
            }
        }, 400);

        return () => clearTimeout(timer);
    }, [onPrintDone]);

    return (
        <div className="ticket-print-area" id="ticket-print-area">
            <div className="ticket">
                {/* Header */}
                <div className="ticket-header">
                    <div className="ticket-logo-text">📚</div>
                    <h1 className="ticket-title">Biblioteca UEES</h1>
                    <p className="ticket-subtitle">Comprobante de Préstamo</p>
                    <div className="ticket-divider-double"></div>
                </div>

                {/* Body */}
                <div className="ticket-body">
                    <div className="ticket-row">
                        <span className="ticket-label">CIF:</span>
                        <span className="ticket-value">{cip}</span>
                    </div>
                    {studentName && (
                        <div className="ticket-row">
                            <span className="ticket-label">Estudiante:</span>
                            <span className="ticket-value ticket-name">{studentName}</span>
                        </div>
                    )}
                    {career && (
                        <div className="ticket-row">
                            <span className="ticket-label">Carrera:</span>
                            <span className="ticket-value ticket-name">{career}</span>
                        </div>
                    )}

                    <div className="ticket-divider"></div>

                    <div className="ticket-row">
                        <span className="ticket-label">Artículo:</span>
                        <span className="ticket-value ticket-bold">{itemType}</span>
                    </div>
                    {inventoryCode && (
                        <div className="ticket-row">
                            <span className="ticket-label">Código Inv.:</span>
                            <span className="ticket-value">{inventoryCode}</span>
                        </div>
                    )}

                    <div className="ticket-divider"></div>

                    <div className="ticket-row">
                        <span className="ticket-label">Fecha:</span>
                        <span className="ticket-value">{fecha}</span>
                    </div>
                    <div className="ticket-row">
                        <span className="ticket-label">Estado:</span>
                        <span className="ticket-value ticket-bold">ACTIVO</span>
                    </div>
                </div>

                {/* Footer */}
                <div className="ticket-footer">
                    <div className="ticket-divider-double"></div>
                    <p className="ticket-notice">
                        Presente este comprobante al<br />
                        devolver el equipo.
                    </p>
                    <p className="ticket-thanks">¡Gracias por su visita!</p>
                    <div className="ticket-divider"></div>
                    <p className="ticket-small">Universidad Evangélica de El Salvador</p>
                </div>
            </div>
        </div>
    );
}
