import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ImagePlus, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/AuthShell';
import { btnPrimary, getApiError, inputClass, labelClass } from '../components/workspace/workspaceUtils';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '', description: '' });
  const [logo, setLogo] = useState(null);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const logoPreview = useMemo(() => (logo ? URL.createObjectURL(logo) : ''), [logo]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleLogo = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return setErrors({ ...errors, logo: 'Please choose an image file' });
    if (file.size > 5 * 1024 * 1024) return setErrors({ ...errors, logo: 'Logo must be under 5MB' });
    setErrors({ ...errors, logo: undefined });
    setLogo(file);
  };

  const validate = () => {
    const found = {};
    if (!form.name.trim()) found.name = 'Organization name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) found.email = 'Enter a valid email';
    if (form.phone && !/^\+?[\d\s\-()]{7,15}$/.test(form.phone)) found.phone = 'Enter a valid phone number';
    if (form.password.length < 6) found.password = 'Password must be at least 6 characters';
    if (form.password !== form.confirmPassword) found.confirmPassword = 'Passwords do not match';
    return found;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const formData = new FormData();
    ['name', 'email', 'phone', 'password', 'description'].forEach((key) => formData.append(key, form[key]));
    if (logo) formData.append('logo', logo);

    setLoading(true);
    setServerError('');
    try {
      await register(formData);
      navigate('/dashboard');
    } catch (err) {
      setServerError(getApiError(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  const field = (name, label, props = {}) => (
    <div>
      <label className={labelClass}>{label}</label>
      <input name={name} value={form[name]} onChange={handleChange} className={inputClass} {...props} />
      {errors[name] && <p className="mt-1 text-sm text-red-600">{errors[name]}</p>}
    </div>
  );

  return (
    <AuthShell
      title="Create your organization"
      subtitle="Start hosting events in minutes."
      footer={<>Already registered? <Link to="/login" className="font-semibold text-indigo-600 hover:underline">Sign in</Link></>}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {serverError && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-100">{serverError}</p>}

        <div className="flex items-center gap-4">
          <label className="group flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-indigo-400 hover:bg-indigo-50">
            {logoPreview ? <img src={logoPreview} alt="Logo preview" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 text-slate-400 group-hover:text-indigo-500" />}
            <input type="file" accept="image/*" className="hidden" onChange={handleLogo} />
          </label>
          <div>
            <p className="text-sm font-medium text-slate-700">Organization logo</p>
            <p className="text-xs text-slate-500">Optional · PNG or JPG up to 5MB</p>
            {errors.logo && <p className="text-sm text-red-600">{errors.logo}</p>}
          </div>
        </div>

        {field('name', 'Organization name *', { placeholder: 'Acme Events' })}
        <div className="grid gap-4 sm:grid-cols-2">
          {field('email', 'Email *', { type: 'email' })}
          {field('phone', 'Phone', { placeholder: '+91 98765 43210' })}
        </div>
        <div>
          <label className={labelClass}>Description</label>
          <textarea name="description" rows={2} value={form.description} onChange={handleChange} className={inputClass} placeholder="What does your organization do?" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('password', 'Password *', { type: 'password' })}
          {field('confirmPassword', 'Confirm password *', { type: 'password' })}
        </div>

        <button type="submit" disabled={loading} className={`${btnPrimary} w-full`}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />} Create account
        </button>
      </form>
    </AuthShell>
  );
}
