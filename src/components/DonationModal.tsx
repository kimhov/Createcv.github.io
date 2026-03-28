import React from 'react';
import { X, CheckCircle } from 'lucide-react';

interface DonationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const DonationModal: React.FC<DonationModalProps> = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-6 max-w-sm w-full relative shadow-2xl">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-1 hover:bg-gray-100 rounded-full transition-colors"
        >
          <X size={20} className="text-gray-500" />
        </button>
        
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold text-gray-800 mb-2">Premium Template</h2>
          <p className="text-sm text-gray-600">សូមបង់ប្រាក់ដើម្បីប្រើប្រាស់រូបគំរូនេះ</p>
        </div>

        <div className="flex justify-center mb-4">
          <img 
            src="https://blogger.googleusercontent.com/img/a/AVvXsEgaPq6dFujjQWIpCVic6bf_wCb8KWBe_Ab-dLzWkCM42yJvYdiSbdwNbGCgQKOELviIlnRLlSXnGXXonlVnErhi1MWmXZIjY-69dlW8rls39zu0oVLZSZBpXo3jQ26J-58BelBrvi7Xd3BbWeiDM1Gkj_HfeTJZstGHF68Eg3Q3VSLIBiW2zZxNtRSylEc" 
            alt="QR Code" 
            className="w-64 h-auto object-contain border rounded-lg"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="text-center mb-6">
          <p className="text-sm text-gray-700 font-medium">ផ្ទេរប្រាក់ទៅលេខកុង៖</p>
          <p className="text-2xl font-bold text-emerald-600 tracking-wider">001453383</p>
        </div>

        <button 
          onClick={onConfirm}
          className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors"
        >
          <CheckCircle size={20} />
          ខ្ញុំបានបង់ប្រាក់រួចរាល់
        </button>
      </div>
    </div>
  );
};

export default DonationModal;
