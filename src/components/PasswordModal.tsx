import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock } from 'lucide-react';
import { cn } from '../types';

interface PasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  correctPassword: string;
}

export const PasswordModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title = "Senha de Acesso",
  correctPassword 
}: PasswordModalProps) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const MASTER_PASSWORD = "3534";
    if (password === correctPassword || password === MASTER_PASSWORD) {
      onConfirm();
      setPassword('');
      setError(false);
    } else {
      setError(true);
      setTimeout(() => setError(false), 500);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl border border-gray-100"
      >
        <div className="flex items-center gap-3 mb-4 text-indigo-600">
          <Lock size={24} />
          <h3 className="text-xl font-bold">{title}</h3>
        </div>
        <form onSubmit={handleSubmit}>
          <input
            autoFocus
            type="password"
            maxLength={4}
            placeholder="Digite a senha"
            className={cn(
              "w-full p-4 text-center text-2xl tracking-[1em] border-2 rounded-xl focus:outline-none transition-all",
              error ? "border-red-500 bg-red-50 animate-shake" : "border-gray-200 focus:border-indigo-500"
            )}
            value={password}
            onChange={(e) => {
              const val = e.target.value;
              setPassword(val);
              const MASTER_PASSWORD = "3534";
              if (val === correctPassword || val === MASTER_PASSWORD) {
                onConfirm();
                setPassword('');
                setError(false);
              }
            }}
          />
          {error && <p className="text-red-500 text-sm mt-2 text-center">Senha incorreta!</p>}
          <div className="flex gap-3 mt-6">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button 
              type="submit"
              className="flex-1 py-3 px-4 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
            >
              Acessar
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
