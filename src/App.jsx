import React, { useState, useEffect, useRef } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  doc,
  setDoc,
  getDoc
} from 'firebase/firestore';
import { auth, db } from './firebase';
import './App.css';

// Sophisticated Carnival Palette
const SLICE_COLORS = [
  '#d32f2f', '#c5a028', '#2d0a0a', '#1a1a2e', '#4a0e0e',
  '#b8860b', '#8b0000', '#daa520', '#000033', '#4e0b0b'
];

// Wheel Component
const SpinWheel = ({ slices, onSpinComplete, disabled }) => {
  const canvasRef = useRef(null);
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const animationRef = useRef(null);

  const drawWheel = (ctx, currentRotation) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 30;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Outer Gold Ring
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 15, 0, 2 * Math.PI);
    ctx.fillStyle = '#c5a028';
    ctx.fill();
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw Bulbs on Ring
    const bulbCount = 24;
    for (let i = 0; i < bulbCount; i++) {
      const angle = (i * (360 / bulbCount) * Math.PI) / 180;
      const bx = centerX + (radius + 15) * Math.cos(angle);
      const by = centerY + (radius + 15) * Math.sin(angle);

      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, 2 * Math.PI);
      // Flicker effect
      const isOn = (Math.floor(Date.now() / 500) + i) % 2 === 0;
      ctx.fillStyle = isOn ? '#fff9e3' : '#444';
      if (isOn) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#fff9e3';
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate((currentRotation * Math.PI) / 180);

    const sliceAngle = (2 * Math.PI) / slices.length;

    slices.forEach((slice, i) => {
      const startAngle = i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      // Draw slice
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = SLICE_COLORS[i % SLICE_COLORS.length];
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Draw text
      ctx.save();
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fff';
      // Sophisticated serif font
      ctx.font = 'bold 16px Cinzel, serif';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 4;
      const text = slice.name.length > 15 ? slice.name.slice(0, 15) + '...' : slice.name;
      ctx.fillText(text.toUpperCase(), radius - 40, 6);
      ctx.restore();
    });

    ctx.restore();

    // Draw Center Ornate Piece
    ctx.beginPath();
    ctx.arc(centerX, centerY, 40, 0, 2 * Math.PI);
    ctx.fillStyle = '#1a1a1a';
    ctx.fill();
    ctx.strokeStyle = '#c5a028';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Tiny inner gold circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, 5, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffd700';
    ctx.fill();

    // Draw Pointer (Top)
    ctx.save();
    ctx.translate(centerX, centerY - radius - 15);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-20, -30);
    ctx.lineTo(20, -30);
    ctx.closePath();
    ctx.fillStyle = '#c5a028';
    ctx.fill();
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  };

  useEffect(() => {
    let animationFrameId;
    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        drawWheel(ctx, rotation);
      }
      animationFrameId = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animationFrameId);
  }, [slices, rotation]);

  const spin = () => {
    if (isSpinning || slices.length === 0 || disabled) return;

    setIsSpinning(true);
    const spinDuration = 5000 + Math.random() * 3000;
    const totalRotation = 2160 + Math.random() * 1440; // 6-10 full rotations
    const startTime = Date.now();
    const startRotation = rotation;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / spinDuration, 1);

      // Sophisticated Quartic Easing
      const easeOut = 1 - Math.pow(1 - progress, 4);
      const currentRotation = startRotation + totalRotation * easeOut;

      setRotation(currentRotation);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        setIsSpinning(false);
        // Calculate winning slice (at the top, which is 270 degrees)
        const normalizedRotation = (currentRotation % 360);
        const sliceAngle = 360 / slices.length;
        // Pointer is at 270 deg (top). We need to find which slice is at 270.
        // Slice 0 starts at 0 deg.
        // Winning index = floor((270 - normalizedRotation) / sliceAngle)
        const winningIndex = Math.floor(((270 - normalizedRotation % 360) + 360) % 360 / sliceAngle);
        onSpinComplete(slices[winningIndex], winningIndex);
      }
    };

    animationRef.current = requestAnimationFrame(animate);
  };

  return (
    <div className="wheel-container">
      <canvas
        ref={canvasRef}
        width={500}
        height={500}
        style={{ maxWidth: '100%', height: 'auto' }}
      />
      <div style={{ textAlign: 'center' }}>
        <button
          onClick={spin}
          disabled={isSpinning || slices.length === 0 || disabled}
          className="spin-button"
        >
          {isSpinning ? 'THE WHEEL TURNS...' : 'TEST YOUR LUCK'}
        </button>
      </div>
    </div>
  );
};

// Auth Forms Component
const AuthForms = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      setError(err.message.replace('Firebase: ', ''));
    }
    setLoading(false);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="logo">🎡</div>
        <h2>{isLogin ? 'THE GRAND ENTRANCE' : 'JOIN THE CARNIVAL'}</h2>
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Identity (Email)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Secret Phrase"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
          {error && <div className="error">{error}</div>}
          <button type="submit" disabled={loading}>
            {loading ? 'OPENING GATES...' : (isLogin ? 'ENTER' : 'REGISTER')}
          </button>
        </form>
        <p className="toggle-auth">
          {isLogin ? "New to the show? " : "Already registered? "}
          <button onClick={() => setIsLogin(!isLogin)}>
            {isLogin ? 'Create Account' : 'Sign In'}
          </button>
        </p>
      </div>
    </div>
  );
};

// Slice Editor Component
const SliceEditor = ({ slices, setSlices }) => {
  const [newSlice, setNewSlice] = useState({ name: '', prizeUrl: '', prizeDescription: '' });

  const addSlice = () => {
    if (newSlice.name.trim()) {
      setSlices([...slices, {
        ...newSlice,
        id: Date.now().toString(),
        name: newSlice.name.trim(),
        prizeUrl: newSlice.prizeUrl.trim() || '#',
        prizeDescription: newSlice.prizeDescription.trim() || newSlice.name.trim()
      }]);
      setNewSlice({ name: '', prizeUrl: '', prizeDescription: '' });
    }
  };

  const removeSlice = (index) => {
    setSlices(slices.filter((_, i) => i !== index));
  };

  const updateSlice = (index, field, value) => {
    const updated = [...slices];
    updated[index] = { ...updated[index], [field]: value };
    setSlices(updated);
  };

  return (
    <div className="slice-editor">
      <h3>📚 PROGRAM OF PRIZES ({slices.length})</h3>

      <div className="add-slice">
        <input
          type="text"
          placeholder="Prize Title"
          value={newSlice.name}
          onChange={(e) => setNewSlice({ ...newSlice, name: e.target.value })}
          onKeyPress={(e) => e.key === 'Enter' && addSlice()}
        />
        <input
          type="text"
          placeholder="Claim URL (optional)"
          value={newSlice.prizeUrl}
          onChange={(e) => setNewSlice({ ...newSlice, prizeUrl: e.target.value })}
        />
        <input
          type="text"
          placeholder="Brief Description"
          value={newSlice.prizeDescription}
          onChange={(e) => setNewSlice({ ...newSlice, prizeDescription: e.target.value })}
        />
        <button onClick={addSlice} className="add-btn">+ ADD TO WHEEL</button>
      </div>

      <div className="slices-list">
        {slices.map((slice, index) => (
          <div key={slice.id || index} className="slice-item">
            <div
              style={{ width: 12, height: 12, borderRadius: '50%', background: SLICE_COLORS[index % SLICE_COLORS.length] }}
            />
            <input
              type="text"
              value={slice.name}
              onChange={(e) => updateSlice(index, 'name', e.target.value)}
              className="slice-name"
            />
            <button onClick={() => removeSlice(index)} className="remove-btn">×</button>
          </div>
        ))}
      </div>
    </div>
  );
};

// Prize Modal Component
const PrizeModal = ({ prize, onClose }) => {
  if (!prize) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="confetti">✨</div>
        <h2>A FEAT OF LUCK!</h2>
        <p className="prize-name">You have won: <strong>{prize.name}</strong></p>
        <p className="prize-desc">{prize.prizeDescription}</p>
        {prize.prizeUrl && prize.prizeUrl !== '#' && (
          <a
            href={prize.prizeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="claim-btn"
          >
            🎁 CLAIM YOUR REWARD
          </a>
        )}
        <button onClick={onClose} className="close-btn">RETURN TO GATES</button>
      </div>
    </div>
  );
};

// Share Component
const ShareWheel = ({ userId }) => {
  const [copied, setCopied] = useState(false);
  const shareUrl = `${window.location.origin}${window.location.pathname}?wheel=${userId}`;

  const copyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="share-section">
      <h3>🔗 SPREAD THE MAGIC</h3>
      <div className="share-url">
        <input type="text" value={shareUrl} readOnly />
        <button onClick={copyLink}>
          {copied ? 'COPIED!' : 'COPY LINK'}
        </button>
      </div>
    </div>
  );
};

// Main App Component
export default function SpinMeApp() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slices, setSlices] = useState([]);
  const [wheelName, setWheelName] = useState('THE GRAND WHEEL');
  const [prize, setPrize] = useState(null);
  const [viewMode, setViewMode] = useState(false);
  const [viewedWheel, setViewedWheel] = useState(null);
  const [saving, setSaving] = useState(false);

  // Check for shared wheel URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedUserId = params.get('wheel');

    if (sharedUserId) {
      loadSharedWheel(sharedUserId);
    }
  }, []);

  const loadSharedWheel = async (userId) => {
    try {
      const wheelDoc = await getDoc(doc(db, 'wheels', userId));
      if (wheelDoc.exists()) {
        const data = wheelDoc.data();
        setViewedWheel(data);
        setViewMode(true);
      }
    } catch (err) {
      console.error('Error loading shared wheel:', err);
    }
  };

  // Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser && !viewMode) {
        // Load user's wheel
        try {
          const wheelDoc = await getDoc(doc(db, 'wheels', currentUser.uid));
          if (wheelDoc.exists()) {
            const data = wheelDoc.data();
            setSlices(data.slices || []);
            setWheelName(data.name || 'THE GRAND WHEEL');
          }
        } catch (err) {
          console.error('Error loading user wheel:', err);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [viewMode]);

  // Save wheel to Firestore
  const saveWheel = async () => {
    if (!user || viewMode) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'wheels', user.uid), {
        name: wheelName,
        slices: slices,
        userId: user.uid,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (err) {
      console.error('Error saving wheel:', err);
    }
    setSaving(false);
  };

  // Auto-save when slices or name change
  useEffect(() => {
    if (user && !viewMode && slices.length > 0) {
      const timeout = setTimeout(saveWheel, 1000);
      return () => clearTimeout(timeout);
    }
  }, [slices, wheelName, user, viewMode]);

  const handleSpinComplete = (winningSlice) => {
    setPrize(winningSlice);
  };

  const exitViewMode = () => {
    setViewMode(false);
    setViewedWheel(null);
    window.history.pushState({}, '', window.location.pathname);
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner">🎡</div>
        <p>PREPARING THE SHOW...</p>
      </div>
    );
  }

  // View mode for shared wheels
  if (viewMode && viewedWheel) {
    return (
      <div className="app view-mode">
        <header>
          <h1>{viewedWheel.name}</h1>
          <button onClick={exitViewMode} className="exit-btn">
            ← START YOUR OWN SHOW
          </button>
        </header>

        <main className="main-content">
          <SpinWheel
            slices={viewedWheel.slices}
            onSpinComplete={handleSpinComplete}
            disabled={false}
          />
        </main>

        <PrizeModal prize={prize} onClose={() => setPrize(null)} />
      </div>
    );
  }

  // Auth screen
  if (!user) {
    return <AuthForms />;
  }

  // Main app
  return (
    <div className="app">
      <header>
        <h1>🎡 SPIN ME</h1>
        <div className="user-info">
          <span>{user.email}</span>
          <button onClick={() => signOut(auth)}>SIGN OUT</button>
        </div>
      </header>

      <main>
        <div className="wheel-section">
          <input
            type="text"
            value={wheelName}
            onChange={(e) => setWheelName(e.target.value)}
            className="wheel-name-input"
            placeholder="WHEEL NAME"
          />
          <SpinWheel
            slices={slices}
            onSpinComplete={handleSpinComplete}
            disabled={false}
          />
          {saving && <span className="saving-indicator">MAGIC IN PROGRESS...</span>}
        </div>

        <div className="editor-section">
          <SliceEditor slices={slices} setSlices={setSlices} />
          <ShareWheel userId={user.uid} />
        </div>
      </main>

      <PrizeModal prize={prize} onClose={() => setPrize(null)} />
    </div>
  );
}
