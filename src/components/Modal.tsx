import React, { useEffect } from 'react';
import styles from './Modal.module.css';
import { X } from 'lucide-react';
import ReactDOM from 'react-dom';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
    /** Вертикальный блок кнопок на всю ширину футера */
    footerVariant?: 'row' | 'stack';
    /** По умолчанию true: клик по затемнению закрывает модалку */
    closeOnBackdropClick?: boolean;
    /** По умолчанию true */
    closeOnEscape?: boolean;
    showCloseButton?: boolean;
}

const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    title,
    children,
    footer,
    footerVariant = 'row',
    closeOnBackdropClick = true,
    closeOnEscape = true,
    showCloseButton = true,
}) => {
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && closeOnEscape) onClose();
        };

        if (isOpen) {
            document.body.style.overflow = 'hidden';
            window.addEventListener('keydown', handleEscape);
        }

        return () => {
            document.body.style.overflow = 'unset';
            window.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen, onClose, closeOnEscape]);

    if (!isOpen) return null;

    return ReactDOM.createPortal(
        <div className={styles.overlay} onClick={closeOnBackdropClick ? onClose : undefined}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <div className={styles.header}>
                    <h3 className={styles.title}>{title}</h3>
                    {showCloseButton && (
                        <button type="button" className={styles.closeButton} onClick={onClose}>
                            <X size={20} />
                        </button>
                    )}
                </div>
                <div className={styles.body}>
                    {children}
                </div>
                {footer && (
                    <div
                        className={
                            footerVariant === 'stack'
                                ? `${styles.footer} ${styles.footerStack}`
                                : styles.footer
                        }
                    >
                        {footer}
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
};

export default Modal;
