import React from 'react';
import { EducationalFact } from '../types';

interface InfoModalProps {
  fact: EducationalFact | null;
  onClose: () => void;
  isLoading: boolean;
}

const InfoModal: React.FC<InfoModalProps> = ({ fact, onClose, isLoading }) => {
  if (!fact && !isLoading) return null;

  return (
    <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white border-4 border-yellow-400 rounded-lg p-6 max-w-md w-full shadow-[8px_8px_0px_0px_rgba(0,0,0,0.5)] relative animate-bounce-in">
        
        {isLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin text-4xl mb-4">🌍</div>
            <p className="font-bold text-teal-600 pixel-font text-xs">Consultando la base de datos de biodiversidad...</p>
          </div>
        ) : (
          <>
            <div className="bg-teal-500 text-white px-4 py-2 -mt-10 mx-auto w-max rounded-full border-2 border-teal-700 shadow-md mb-4 pixel-font text-xs">
              DATOS DE CAMPO
            </div>
            
            <h2 className="text-2xl font-bold text-teal-800 mb-2 text-center">{fact?.title}</h2>
            
            <div className="bg-yellow-100 p-4 rounded-lg border-l-4 border-yellow-400 mb-6">
              <p className="text-gray-800 text-lg leading-relaxed font-medium">
                "{fact?.content}"
              </p>
            </div>

            <button
              onClick={onClose}
              className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-4 rounded border-b-4 border-green-700 active:border-b-0 active:mt-1 transition-all pixel-font text-sm"
            >
              ¡ENTENDIDO, AGENTE!
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default InfoModal;