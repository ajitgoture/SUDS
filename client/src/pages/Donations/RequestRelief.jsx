import React, { useState, useContext } from 'react';
import axios from 'axios';
import { AppContext } from '../../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { Utensils, Shirt } from 'lucide-react';

export default function RequestRelief({ type = 'food' }) {
  const { addAlert } = useContext(AppContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    items: '',
    quantity: '',
    urgency: 'medium',
    notes: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (type === 'food') {
        await axios.post('/api/food/request', {
          foodType: 'any', // satisfies Mongoose enum ['veg', 'non-veg', 'any']
          servingsNeeded: Number(formData.quantity) || 1,
          urgency: formData.urgency,
          preferredTime: `Requested Items: ${formData.items}. ${formData.notes || ''}`.trim()
        });
      } else {
        await axios.post('/api/clothes/request', {
          genderType: 'mixed', // satisfies Mongoose enum ['male', 'female', 'kids', 'mixed']
          sizesNeeded: [formData.items],
          quantityNeeded: Number(formData.quantity) || 1,
          urgency: formData.urgency
        });
      }

      addAlert(`${type === 'food' ? 'Food' : 'Clothes'} request published successfully!`, 'success');
      navigate('/dashboard');
    } catch (err) {
      console.error('Request failed:', err);
      addAlert(err.response?.data?.message || 'Failed to publish request. Please try again.', 'error');
    }
    setLoading(false);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className={`rounded-3xl p-8 text-white shadow-xl ${type === 'food' ? 'bg-orange-600' : 'bg-indigo-600'}`}>
        <div className="flex items-center gap-3 mb-2">
          {type === 'food' ? <Utensils className="h-8 w-8" /> : <Shirt className="h-8 w-8" />}
          <h1 className="text-3xl font-black">Request {type === 'food' ? 'Food' : 'Clothes'}</h1>
        </div>
        <p className="font-medium text-white/80">
          Create a verified request for your organization. Nearby donors and NGOs will be notified.
        </p>
      </div>

      <div className="mt-8 rounded-3xl bg-white p-6 shadow-xl border border-slate-100 dark:bg-slate-950 dark:border-slate-800">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-bold mb-2">What do you need?</label>
            <input
              required
              type="text"
              placeholder={type === 'food' ? "e.g., Rice, Dal, Vegetables" : "e.g., Blankets, Winter Coats"}
              className="w-full rounded-xl border p-3"
              value={formData.items}
              onChange={e => setFormData({...formData, items: e.target.value})}
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-2">Quantity Needed</label>
            <input
              required
              type="number"
              min="1"
              placeholder={type === 'food' ? "Number of people to feed" : "Number of items"}
              className="w-full rounded-xl border p-3"
              value={formData.quantity}
              onChange={e => setFormData({...formData, quantity: e.target.value})}
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-2">Urgency</label>
            <select
              className="w-full rounded-xl border p-3"
              value={formData.urgency}
              onChange={e => setFormData({...formData, urgency: e.target.value})}
            >
              <option value="low">Low (Next few days)</option>
              <option value="medium">Medium (Tomorrow)</option>
              <option value="high">High (Today)</option>
              <option value="critical">Critical (Immediate)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full rounded-xl py-4 font-black text-white shadow-lg transition-transform hover:scale-[1.02] ${type === 'food' ? 'bg-orange-600 hover:bg-orange-700' : 'bg-indigo-600 hover:bg-indigo-700'}`}
          >
            {loading ? 'Publishing...' : `Publish ${type === 'food' ? 'Food' : 'Clothes'} Request`}
          </button>
        </form>
      </div>
    </div>
  );
}
