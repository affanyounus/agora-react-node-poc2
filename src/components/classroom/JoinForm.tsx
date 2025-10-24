import React, { useState } from 'react';
import type { UserJoinData, UserRole } from '../../types/agora';

interface JoinFormProps {
  onJoin: (joinData: UserJoinData) => void;
  loading: boolean;
}

export const JoinForm: React.FC<JoinFormProps> = ({ onJoin, loading }) => {
  const [formData, setFormData] = useState({
    channelName: '',
    uid: '', // Keep as string for input handling
    role: 'student' as UserRole
  });

  const [errors, setErrors] = useState<{
    channelName?: string;
    uid?: string;
  }>({});

  const validateForm = (): boolean => {
    const newErrors: {
      channelName?: string;
      uid?: string;
    } = {};

    if (!formData.channelName.trim()) {
      newErrors.channelName = 'Channel name is required';
    } else if (formData.channelName.length < 3) {
      newErrors.channelName = 'Channel name must be at least 3 characters';
    } else if (!/^[a-zA-Z0-9\-_]+$/.test(formData.channelName)) {
      newErrors.channelName = 'Channel name can only contain letters, numbers, hyphens and underscores';
    }

    if (!formData.uid || formData.uid.toString().trim() === '') {
      newErrors.uid = 'User ID is required';
    } else {
      const uidStr = formData.uid.toString();
      if (!/^\d+$/.test(uidStr)) {
        newErrors.uid = 'User ID must be a number';
      } else if (parseInt(uidStr) <= 0) {
        newErrors.uid = 'User ID must be a positive number';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validateForm()) {
      const joinData: UserJoinData = {
        channelName: formData.channelName,
        uid: parseInt(formData.uid), // Convert string to number
        role: formData.role
      };
      onJoin(joinData);
    }
  };

  const handleInputChange = (field: 'channelName' | 'uid' | 'role', value: string | UserRole) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear error when user starts typing (only for channelName and uid)
    if ((field === 'channelName' || field === 'uid') && errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Join Classroom</h1>
          <p className="text-gray-600">Enter your details to join the interactive session</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Channel Name */}
          <div>
            <label htmlFor="channelName" className="block text-sm font-medium text-gray-700 mb-2">
              Channel Name
            </label>
            <input
              type="text"
              id="channelName"
              value={formData.channelName}
              onChange={(e) => handleInputChange('channelName', e.target.value)}
              className={`text-black w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                errors.channelName ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="e.g., math-class-101"
              disabled={loading}
            />
            {errors.channelName && (
              <p className="mt-1 text-sm text-red-600">{errors.channelName}</p>
            )}
          </div>

          {/* User ID */}
          <div>
            <label htmlFor="uid" className="block text-sm font-medium text-gray-700 mb-2">
              User ID
            </label>
            <input
              type="number"
              id="uid"
              value={formData.uid}
              onChange={(e) => handleInputChange('uid', e.target.value)}
              className={`text-black w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                errors.uid ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="e.g., 12345"
              min="1"
              disabled={loading}
            />
            {errors.uid && (
              <p className="mt-1 text-sm text-red-600">{errors.uid}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">Enter a unique number to identify yourself</p>
          </div>

          {/* Role Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Join as
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleInputChange('role', 'student')}
                className={`p-4 border-2 rounded-lg transition-all ${
                  formData.role === 'student'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300 text-gray-700'
                }`}
                disabled={loading}
              >
                  <span className="text-sm font-medium">Student</span>
              </button>
              
              <button
                type="button"
                onClick={() => handleInputChange('role', 'teacher')}
                className={`p-4 border-2 rounded-lg transition-all ${
                  formData.role === 'teacher'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300 text-gray-700'
                }`}
                disabled={loading}
              >
                <span className="text-sm font-medium">Teacher</span>
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Generating Token...
              </div>
            ) : (
              'Join Classroom'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};