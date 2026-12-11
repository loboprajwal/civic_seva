import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import AuthLayout from '../components/AuthLayout';
import { CATEGORIES } from '../utils/civicHelpers';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'CITIZEN',
    department: 'NONE',
    phoneNumber: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === 'role' && value !== 'DEPT_OFFICER') {
        updated.department = 'NONE';
      }
      return updated;
    });
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    setServerError('');
  };

  const validateForm = () => {
    const tempErrors = {};
    const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;

    if (!formData.username.trim()) {
      tempErrors.username = 'Username is required.';
    } else if (formData.username.trim().length < 3) {
      tempErrors.username = 'Username must be at least 3 characters.';
    }

    if (!formData.email) {
      tempErrors.email = 'Email address is required.';
    } else if (!emailRegex.test(formData.email)) {
      tempErrors.email = 'Enter a valid email address.';
    }

    if (!formData.password) {
      tempErrors.password = 'Password is required.';
    } else if (formData.password.length < 5) {
      tempErrors.password = 'Password must be at least 5 characters.';
    }

    if (formData.phoneNumber && !/^\+?[0-9\s-]{8,15}$/.test(formData.phoneNumber)) {
      tempErrors.phoneNumber = 'Enter a valid phone number.';
    }

    if (formData.role === 'DEPT_OFFICER' && formData.department === 'NONE') {
      tempErrors.department = 'Select the officer’s department.';
    }

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validateForm()) return;

    setIsSubmitting(true);
    const result = await register(formData);
    setIsSubmitting(false);

    if (result.success) {
      const user = result.user;
      if (user.role === 'ADMIN') navigate('/admin');
      else if (user.role === 'DEPT_OFFICER') navigate('/officer');
      else navigate('/dashboard');
    } else {
      setServerError(result.message);
    }
  };

  const inputClass = (hasError) =>
    `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition ${
      hasError
        ? 'border-red-400 focus:ring-2 focus:ring-red-100'
        : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15'
    }`;

  return (
    <AuthLayout
      title="Create your CivicSeva account"
      subtitle="Join citizens, officers, and administrators improving local infrastructure."
    >
      {serverError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Username</label>
            <input
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="johndoe"
              className={inputClass(errors.username)}
            />
            {errors.username && <p className="text-red-600 text-xs mt-1">{errors.username}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Phone (Optional)
            </label>
            <input
              type="text"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleChange}
              placeholder="+91 98765 43210"
              className={inputClass(errors.phoneNumber)}
            />
            {errors.phoneNumber && (
              <p className="text-red-600 text-xs mt-1">{errors.phoneNumber}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
          <input
            type="email"
            name="email"
            autoComplete="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="name@example.com"
            className={inputClass(errors.email)}
          />
          {errors.email && <p className="text-red-600 text-xs mt-1">{errors.email}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Account Role</label>
          <select
            name="role"
            value={formData.role}
            onChange={handleChange}
            className={inputClass(false)}
          >
            <option value="CITIZEN">Citizen / Volunteer</option>
            <option value="DEPT_OFFICER">Department Officer</option>
            <option value="ADMIN">System Administrator</option>
          </select>
        </div>

        {formData.role === 'DEPT_OFFICER' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Assigned Department
            </label>
            <select
              name="department"
              value={formData.department}
              onChange={handleChange}
              className={inputClass(errors.department)}
            >
              <option value="NONE">Select a department...</option>
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
            {errors.department && (
              <p className="text-red-600 text-xs mt-1">{errors.department}</p>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="new-password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Minimum 5 characters"
              className={`${inputClass(errors.password)} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && <p className="text-red-600 text-xs mt-1">{errors.password}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold py-2.5 px-4 shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>{isSubmitting ? 'Creating account...' : 'Create Account'}</span>
          {!isSubmitting && <ArrowRight className="w-4 h-4" />}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-slate-200 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="text-teal-700 font-semibold hover:text-teal-800 hover:underline">
          Sign in
        </Link>
      </div>
    </AuthLayout>
  );
};

export default Register;
