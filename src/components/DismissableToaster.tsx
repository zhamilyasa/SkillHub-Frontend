import React from 'react';
import { Toaster, ToastBar, toast, type Toast } from 'react-hot-toast';

/**
 * Глобальные уведомления с кнопкой закрытия (ручной dismiss + автоскрытие по duration).
 */
export const DismissableToaster: React.FC = () => (
    <Toaster
        position="top-right"
        reverseOrder={false}
        toastOptions={{
            duration: 4000,
            success: { duration: 5000 },
        }}
    >
        {(t: Toast) => (
            <ToastBar toast={t} position={t.position || 'top-right'}>
                {({ icon, message }) => (
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '0.5rem',
                            width: '100%',
                            minWidth: 0,
                        }}
                    >
                        {icon}
                        <div style={{ flex: '1 1 auto', minWidth: 0 }}>{message}</div>
                        <button
                            type="button"
                            aria-label="Закрыть уведомление"
                            onClick={() => toast.dismiss(t.id)}
                            style={{
                                flexShrink: 0,
                                margin: '-2px -4px 0 0',
                                padding: '2px 6px',
                                border: 'none',
                                borderRadius: 6,
                                background: 'transparent',
                                color: '#6b7280',
                                cursor: 'pointer',
                                fontSize: '1.125rem',
                                lineHeight: 1,
                            }}
                        >
                            ×
                        </button>
                    </div>
                )}
            </ToastBar>
        )}
    </Toaster>
);
