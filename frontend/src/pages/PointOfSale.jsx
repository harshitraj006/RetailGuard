import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { ShoppingCart, CreditCard, Banknote, CheckCircle, AlertCircle, Trash2, Loader2, Minus, Plus } from 'lucide-react';

const PointOfSale = () => {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [receivedAmount, setReceivedAmount] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isVerifyMode, setIsVerifyMode] = useState(false);
  const [lastTxnId, setLastTxnId] = useState(null);
  const pollingRef = useRef(null);

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    const res = await axios.get('http://127.0.0.1:8000/inventory/');
    setItems(res.data);
  };

  const addToCart = (item) => {
    const existing = cart.find(c => c.id === item.id);
    if (existing) {
      setCart(cart.map(c => c.id === item.id ? { ...c, qty: c.qty + 1 } : c));
    } else {
      setCart([...cart, { ...item, qty: 1 }]);
    }
  };

  const removeFromCart = (id) => {
    setCart(cart.filter(c => c.id !== id));
  };

  const updateCartQty = (id, delta) => {
    setCart(cart.map(c => {
      if (c.id === id) {
        return { ...c, qty: c.qty + delta };
      }
      return c;
    }).filter(c => c.qty > 0));
  };

  const total = cart.reduce((acc, current) => acc + (current.price * current.qty), 0);

  const processPayment = async (method) => {
    let amt = parseFloat(receivedAmount || 0);
    
    // If UPI, intentionally simulate a mismatch randomly to demonstrate features
    if (method === 'UPI' && Math.random() > 0.5) {
        amt = total - 100; // Simulated mistake of 100 rs short
    } else if (method === 'UPI') {
        amt = total;
    }

    const payload = {
      items: cart.map(c => ({ item_id: c.id, qty: c.qty, price_per_unit: c.price })),
      total_amount: amt,
      expected_amount: total,
      payment_method: method
    };

    const res = await axios.post('http://127.0.0.1:8000/transactions/', payload);
    setLastTxnId(res.data.id);
    
    if (method === 'UPI') {
      setIsVerifyMode(true);
      setSuccessMsg('UPI Order created. Waiting for Bank SMS verification...');
    } else {
      setSuccessMsg('Cash Transaction Saved!');
      resetCart();
    }
  };

  useEffect(() => {
    if (isVerifyMode && lastTxnId) {
      pollingRef.current = setInterval(async () => {
        try {
          const res = await axios.get(`http://127.0.0.1:8000/transactions/${lastTxnId}`);
          if (res.data.status !== 'Pending_UPI') {
            clearInterval(pollingRef.current);
            if (res.data.status === 'Success') {
              setSuccessMsg(`UPI Payment Verified! Received ₹${res.data.total_amount}`);
              resetCart();
            } else {
              setErrorMsg(`Mismatch Detected: Received ₹${res.data.total_amount} instead of ₹${res.data.expected_amount}`);
              setIsVerifyMode(false);
              // Do not reset cart on error, let the user decide how to proceed (e.g. ask for cash diff)
            }
          }
        } catch (e) {
          console.error(e);
        }
      }, 1000);
    }
    return () => clearInterval(pollingRef.current);
  }, [isVerifyMode, lastTxnId]);

  const resetCart = () => {
    setTimeout(() => {
      setCart([]);
      setReceivedAmount('');
      setSuccessMsg('');
      setErrorMsg('');
      setIsVerifyMode(false);
      setLastTxnId(null);
      fetchInventory();
    }, 3000);
  };


  const getItemName = (nameObj) => {
      if (typeof nameObj === 'string') return nameObj;
      return nameObj[i18n.language] || nameObj.en || "Unknown";
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in slide-in-from-bottom-4 duration-500 fade-in">
      
      {/* Items Selection */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
        <h2 className="text-xl font-bold text-slate-800 mb-6">{t('nav_inventory')}</h2>
        <div className="grid grid-cols-2 gap-4">
          {items.map(item => (
            <button 
              key={item.id} 
              onClick={() => addToCart(item)}
              className="p-4 border border-slate-200 rounded-2xl text-left hover:border-indigo-300 hover:bg-indigo-50/50 hover:shadow-md hover:-translate-y-1 transition-all"
            >
              <h3 className="font-bold text-slate-800">{getItemName(item.name)}</h3>
              <div className="flex justify-between mt-2 text-sm">
                <span className="text-slate-500">{t('stock')}: {item.stock}</span>
                <span className="text-emerald-600 font-bold">₹{item.price}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Cart & Payment */}
      <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-6 flex flex-col relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full blur-2xl -z-10 -mr-10 -mt-10"></div>
        
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center">
          <ShoppingCart className="w-5 h-5 mr-2 text-indigo-500" />
          {'Current Order'}
        </h2>
        
        <div className="flex-1 space-y-4 mb-6 overflow-y-auto min-h-[200px]">
          {cart.map(c => (
            <div key={c.id} className="flex justify-between items-center bg-slate-50 p-3 rounded-xl px-4 border border-slate-100 group">
              <div>
                <div className="font-semibold text-slate-800">{getItemName(c.name)}</div>
                <div className="text-xs text-slate-500">{c.qty} x ₹{c.price}</div>
              </div>
              <div className="flex items-center space-x-4">
                <div className="flex items-center bg-white rounded-lg border border-slate-200">
                  <button onClick={() => updateCartQty(c.id, -1)} className="p-1 text-slate-500 hover:bg-slate-100 rounded-l-lg"><Minus className="w-4 h-4" /></button>
                  <span className="w-8 text-center text-sm font-semibold text-slate-700">{c.qty}</span>
                  <button onClick={() => updateCartQty(c.id, 1)} className="p-1 text-slate-500 hover:bg-slate-100 rounded-r-lg"><Plus className="w-4 h-4" /></button>
                </div>
                <div className="font-bold text-slate-800 w-16 text-right">₹{c.qty * c.price}</div>
                <button 
                  onClick={() => removeFromCart(c.id)}
                  className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
          {cart.length === 0 && (
            <div className="text-center text-slate-400 mt-10 p-4 border-2 border-dashed border-slate-100 rounded-2xl">
              Tap items to add them to cart
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 pt-6 mt-auto">
          <div className="flex justify-between text-2xl font-extrabold text-slate-800 mb-6">
            <span>{t('total')}</span>
            <span className="text-indigo-600">₹{total}</span>
          </div>

          <div className="mb-6 space-y-2">
            <label className="text-sm font-semibold text-slate-600">{t('received_amt')} (Cash)</label>
            <input 
              type="number"
              min="0"
              value={receivedAmount} 
              onChange={e => {
                  const val = parseFloat(e.target.value);
                  if (val >= 0 || e.target.value === '') {
                      setReceivedAmount(e.target.value);
                  }
              }}
              placeholder="Enter amount given by customer"
              className="w-full p-4 border border-slate-200 rounded-2xl bg-slate-50 focus:ring-2 focus:ring-indigo-200 focus:bg-white outline-none text-lg font-medium transition-all"
            />
          </div>

          {successMsg && (
            <div className="mb-4 p-3 bg-emerald-50 text-emerald-700 flex items-center rounded-xl border border-emerald-100 font-medium">
              <CheckCircle className="w-5 h-5 mr-2" />
              {successMsg}
            </div>
          )}
          
          {errorMsg && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 flex items-center rounded-xl border border-red-100 font-medium text-sm">
              <AlertCircle className="w-5 h-5 mr-2" />
              {errorMsg}
            </div>
          )}

          {isVerifyMode ? (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 p-6 bg-indigo-50 rounded-2xl flex flex-col items-center text-center">
                <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-2" />
                <h4 className="font-bold text-indigo-900">Waiting for Bank SMS...</h4>
                <p className="text-sm text-indigo-700">Please complete the payment on your UPI app. The system will automatically detect the transaction.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <button 
                disabled={cart.length === 0}
                onClick={() => processPayment('Cash')}
                className="py-4 bg-slate-800 text-white rounded-2xl font-bold flex flex-col items-center justify-center hover:bg-slate-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                <Banknote className="w-6 h-6 mb-1 text-slate-300 group-hover:scale-110 transition-transform" />
                {t('pay_cash')}
              </button>
              <button 
                disabled={cart.length === 0}
                onClick={() => processPayment('UPI')}
                className="py-4 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-2xl font-bold flex flex-col items-center justify-center transition-all shadow-md shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                <CreditCard className="w-6 h-6 mb-1 text-indigo-200 group-hover:scale-110 transition-transform" />
                Initiate UPI
              </button>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default PointOfSale;
