import React, { useContext, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { UploadCloud } from 'lucide-react';

const Settings = () => {
  const { user, updateProfile } = useContext(AuthContext);
  const [name, setName] = useState(user.name || '');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [profileImage, setProfileImage] = useState(user.profile_image || '');

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setMessage('Error: Image size must be less than 2MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateProfile(name, password, profileImage);
      setMessage('Profile updated successfully!');
      setPassword(''); // Clear password field
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('Error updating profile.');
    }
  };

  return (
    <div className="animate-fade-in" style={{ width: '100%', maxWidth: '800px' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 className="text-gradient" style={{ fontSize: '2.5rem' }}>Account Settings</h2>
        <p style={{ color: 'var(--text-muted)' }}>Manage your profile and preferences.</p>
      </div>
      
      <div className="card">
        <form onSubmit={handleSubmit}>
          
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2rem' }}>
            <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'var(--bg-base)', overflow: 'hidden', marginBottom: '1rem', border: '2px solid var(--primary-color)' }}>
              {profileImage ? (
                <img src={profileImage} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <UploadCloud size={32} style={{ color: 'var(--text-muted)' }} />
                </div>
              )}
            </div>
            <label className="btn btn-secondary" style={{ cursor: 'pointer', padding: '0.5rem 1rem', fontSize: '0.875rem' }}>
              Upload Image
              <input type="file" accept="image/*" onChange={handleImageChange} style={{ display: 'none' }} />
            </label>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Max size: 2MB</p>
          </div>

          <div className="input-group">
            <label>Name</label>
            <input type="text" className="input-field" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          
          <div className="input-group">
            <label>Email (Read-only)</label>
            <input type="email" className="input-field" value={user.email} disabled style={{ opacity: 0.7, cursor: 'not-allowed' }} />
          </div>
          
          <div className="input-group">
            <label>New Password (Optional)</label>
            <input type="password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Leave blank to keep current password" />
          </div>
          
          <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem', width: '100%' }}>
            Save Changes
          </button>
          
          {message && (
            <p style={{ marginTop: '1rem', color: message.includes('Error') ? '#ef4444' : 'var(--primary-color)', fontWeight: 600, textAlign: 'center' }}>
              {message}
            </p>
          )}
        </form>
      </div>
    </div>
  );
};

export default Settings;
