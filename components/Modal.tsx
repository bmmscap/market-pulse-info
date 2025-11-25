
import React from 'react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    isLoading: boolean;
    children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, isLoading, children }) => {
    if (!isOpen) return null;

    return (
        <div 
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
            onClick={onClose}
        >
            <div 
                className="bg-white rounded-lg shadow-xl p-6 w-full max-w-2xl transform transition-all"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-2xl font-bold text-[#003049]">{title}</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-3xl">&times;</button>
                </div>
                <div>
                    {isLoading ? (
                        <div className="flex justify-center items-center my-8">
                            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-[#003049]"></div>
                        </div>
                    ) : (
                        <div className="text-gray-700 whitespace-pre-wrap">{children}</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Modal;
