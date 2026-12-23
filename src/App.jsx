import React, { createContext, useContext, useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { Routes, Route, Navigate, NavLink, useNavigate, useLocation, useParams } from 'react-router-dom';
import { LayoutDashboard, UserRound, FolderKanban, Award, BriefcaseBusiness, GraduationCap, PanelsTopLeft, MessageSquare, Settings, LogOut, Search, Bell, Plus, Eye, Trash2, Pencil, Menu, X, Sparkles, TrendingUp, FileText, CheckCircle2, ChevronRight, Sun, Moon } from 'lucide-react';
import api from './api';
import html2pdf from 'html2pdf.js';

const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);
function Avatar({ user, className = 'avatar' }) {
  return (
    <div className={`${className} avatar-circle`}>
      {user?.profileImage ? (
        <img
          src={user.profileImage}
          alt="Profile"
        />
      ) : (
        (user?.name || 'U').charAt(0).toUpperCase()
      )}
    </div>
  );
}

const navItems = [
  ['Overview','/dashboard',LayoutDashboard],
  ['Profile','/profile',UserRound],
  ['Projects','/projects',FolderKanban],
  ['Skills','/skills',Award],
  ['Experience','/experience',BriefcaseBusiness],
  ['Education','/education',GraduationCap],
  ['CV Builder','/cv-builder',FileText],
  ['Templates','/templates',PanelsTopLeft],
  ['Messages','/messages',MessageSquare],
  ['Settings','/settings',Settings]
];


function App() {
  const [user,setUser] = useState(null), [loading,setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState(
  localStorage.getItem('dp_template') || 'Aurora'
);
  useEffect(() => { if(localStorage.getItem('dp_token')) api.get('/auth/me').then(r=>setUser(r.data.user)).catch(()=>localStorage.removeItem('dp_token')).finally(()=>setLoading(false)); else setLoading(false); },[]);
 const authValue = {
  user,
  setUser,
  selectedTemplate,
  setSelectedTemplate
};
  if(loading) return <div className="loading-screen">Loading your workspace…</div>;
  return <AuthContext.Provider value={authValue}><Routes>
    <Route path="/login" element={user?<Navigate to="/dashboard"/>:<AuthPage mode="login"/>}/>
    <Route path="/signup" element={user?<Navigate to="/dashboard"/>:<AuthPage mode="signup"/>}/>
    <Route path="/*" element={user?<Shell/>:<Navigate to="/login"/>}/>
  </Routes></AuthContext.Provider>;
}

function AuthPage({mode}) {
  const {setUser}=useAuth(), nav=useNavigate(), [form,setForm]=useState({name:'',email:'',password:''}), [error,setError]=useState(''), [busy,setBusy]=useState(false);
  const signup=mode==='signup';
  const submit=async e=>{e.preventDefault();setError('');setBusy(true);try{const r=await api.post(`/auth/${signup?'signup':'login'}`,form);localStorage.setItem('dp_token',r.data.token);setUser(r.data.user);nav('/dashboard');}catch(err){setError(err.response?.data?.message||'Unable to connect. Check MongoDB and try again.');}finally{setBusy(false);}};
  return <div className="auth-wrap"><section className="auth-brand"><div className="brand"><span className="brand-mark">✦</span> devportfolio</div><div className="brand-copy"><span className="eyebrow">YOUR WORK. YOUR STORY.</span><h1>Build a portfolio that moves you forward.</h1><p>A complete workspace to manage your profile, projects, skills and professional journey.</p><div className="pill-row"><span>Showcase work</span><span>Grow skills</span><span>Get noticed</span></div></div><small>DEVPORTFOLIO BUILDER · YOUR CAREER, YOUR WAY</small></section>
  <section className="auth-form-side"><form className="auth-form" onSubmit={submit}><span className="eyebrow">WELCOME TO YOUR WORKSPACE</span><h2>{signup?'Create your account':'Sign in to continue'}</h2><p>Access your portfolio dashboard and manage your work.</p>{signup&&<label>Full name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Your name"/></label>}<label>Email address<input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></label><label>Password<input required minLength="6" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="At least 6 characters"/></label>{error&&<div className="error">{error}</div>}<button className="primary wide" disabled={busy}>{busy?'Please wait…':signup?'Create account':'Sign in'}</button><div className="auth-switch">{signup?'Already have an account?':'Don’t have an account?'} <NavLink to={signup?'/login':'/signup'}>{signup?'Sign in':'Create one'}</NavLink></div><div className="demo-note"><b>MongoDB authentication</b><span>Your account details are stored securely with a hashed password.</span></div></form></section></div>;
}


function CVBuilder({ user }) {
  const navigate = useNavigate();

  const sectionOptions = [
    { key: 'summary', label: 'Professional Summary' },
    { key: 'experience', label: 'Work Experience' },
    { key: 'education', label: 'Education' },
    { key: 'projects', label: 'Projects' },
    { key: 'skills', label: 'Skills' },
    { key: 'certifications', label: 'Certifications' },
    { key: 'languages', label: 'Languages' }
  ];

  const [form, setForm] = useState({
    fullName: user?.name || '',
    jobTitle: '',
    template: 'aurora',
    email: user?.email || '',
    phone: '',
    address: '',
    summary: '',
    education: '',
    experience: '',
    skills: '',
    projects: '',
    certifications: '',
    languages: '',
    sectionsOrder: [
      'summary',
      'experience',
      'education',
      'projects',
      'skills',
      'certifications',
      'languages'
    ]
  });

  const [photo, setPhoto] = useState(user?.profileImage || '');
  const [saving, setSaving] = useState(false);

  const update = (e) => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const moveSection = (index, direction) => {
    setForm(prev => {
      const order = [...prev.sectionsOrder];
      const newIndex = index + direction;

      if (newIndex < 0 || newIndex >= order.length) {
        return prev;
      }

      [order[index], order[newIndex]] = [
        order[newIndex],
        order[index]
      ];

      return {
        ...prev,
        sectionsOrder: order
      };
    });
  };

  const uploadPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Please select an image smaller than 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result);
    reader.readAsDataURL(file);
  };

  const saveCV = async () => {
    if (!form.fullName.trim()) {
      alert('Please enter your full name.');
      return;
    }

    try {
      setSaving(true);

      await api.post('/cvs', {
        ...form,
        title: form.jobTitle || 'My Professional CV',
        photo
      });

      alert('CV saved successfully!');
      navigate('/my-cvs');

    } catch (error) {
      console.error('CV Save Error:', error);
      alert(error.response?.data?.message || 'Could not save CV.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cv-builder">
      <div className="page-head">
        <div>
          <span className="eyebrow">CAREER TOOLS</span>
          <h1>Create Professional CV</h1>
          <p>Build your professional resume with a modern design.</p>
        </div>

        <button type="button" onClick={() => navigate('/my-cvs')}>
          My CVs
        </button>
      </div>

      <div className="cv-editor-layout">
        <div className="panel cv-form-panel">
          <h3>Personal Information</h3>

          <label>Profile Picture</label>

          <div className="cv-photo-upload">
            <div className="cv-photo-circle">
              {photo ? <img src={photo} alt="Profile" /> : 'Photo'}
            </div>

            <label className="primary">
              Upload Photo
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={uploadPhoto}
              />
            </label>
          </div>

          <div className="cv-template-selector">
            <span>Choose Your CV Design</span>

            {['minimal', 'modern', 'aurora'].map(template => (
              <button
                key={template}
                type="button"
                className={form.template === template ? 'active' : ''}
                onClick={() => setForm(prev => ({ ...prev, template }))}
              >
                {template.charAt(0).toUpperCase() + template.slice(1)}
              </button>
            ))}
          </div>

          {[
            ['fullName', 'Full Name'],
            ['jobTitle', 'Professional Title'],
            ['email', 'Email Address'],
            ['phone', 'Phone Number'],
            ['address', 'Location']
          ].map(([name, label]) => (
            <label className="cv-field" key={name}>
              {label}
              <input
                name={name}
                value={form[name]}
                onChange={update}
                placeholder={label}
              />
            </label>
          ))}

          <h3>Professional Details</h3>

          <div className="cv-reorder-panel">
            <h4>Arrange CV Sections</h4>
            <p>Use the arrows to change the order of sections in your CV.</p>

            {form.sectionsOrder.map((section, index) => {
              const item = sectionOptions.find(
                option => option.key === section
              );

              if (!item) return null;

              return (
                <div className="cv-reorder-item" key={section}>
                  <span>{index + 1}. {item.label}</span>

                  <div className="cv-reorder-buttons">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveSection(index, -1)}
                      aria-label={`Move ${item.label} up`}
                    >
                      ↑
                    </button>

                    <button
                      type="button"
                      disabled={index === form.sectionsOrder.length - 1}
                      onClick={() => moveSection(index, 1)}
                      aria-label={`Move ${item.label} down`}
                    >
                      ↓
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {sectionOptions.map(({ key, label }) => (
            <label className="cv-field" key={key}>
              {label}
              <textarea
                name={key}
                value={form[key]}
                onChange={update}
                placeholder={`Enter your ${label.toLowerCase()}...`}
              />
            </label>
          ))}

          <button
            type="button"
            className="primary"
            onClick={saveCV}
            disabled={saving}
          >
            {saving ? 'Saving CV...' : 'Save CV'}
          </button>

          <button
            type="button"
            className="cv-cancel-button"
            onClick={() => navigate('/my-cvs')}
          >
            Cancel
          </button>
        </div>

        <div className="cv-preview-area">
          <div className="cv-preview-toolbar">
            <b>Live CV Preview</b>
            <span>{form.template.toUpperCase()} EDITION</span>
          </div>

          <div className={`cv-paper cv-template-${form.template}`}>
            <header className="cv-paper-header">
              <div>
                <h1>{form.fullName || 'Your Name'}</h1>
                <h2>{form.jobTitle || 'Professional Title'}</h2>
                <p>
                  {form.email}
                  {form.phone && ` | ${form.phone}`}
                </p>
                <p>{form.address}</p>
              </div>

              {photo && (
                <img
                  className="cv-preview-photo"
                  src={photo}
                  alt="Profile"
                />
              )}
            </header>

            {form.sectionsOrder.map(section => {
              const item = sectionOptions.find(
                option => option.key === section
              );

              const content = form[section];

              if (!item || !content?.trim()) return null;

              return (
                <section className="cv-preview-section" key={section}>
                  <h3>{item.label}</h3>
                  <p>{content}</p>
                </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function MyCVs() {
  const navigate = useNavigate();

  const [savedCVs, setSavedCVs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [duplicating, setDuplicating] = useState(null);

  const fetchCVs = async () => {
    try {
      const response = await api.get('/cvs');
      setSavedCVs(response.data.cvs || []);
    } catch (error) {
      console.error('Could not load CVs:', error);
      alert('Could not load your saved CVs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCVs();
  }, []);

  const deleteCV = async (id) => {
    if (!window.confirm('Are you sure you want to delete this CV?')) {
      return;
    }

    try {
      await api.delete(`/cvs/${id}`);
      setSavedCVs(prev => prev.filter(cv => cv._id !== id));
      alert('CV deleted successfully.');
    } catch (error) {
      console.error(error);
      alert('Could not delete CV.');
    }
  };

  const duplicateCV = async (cv) => {
    try {
      setDuplicating(cv._id);

      const {
        _id,
        user,
        createdAt,
        updatedAt,
        __v,
        ...cvData
      } = cv;

      await api.post('/cvs', {
        ...cvData,
        title: `${cv.title || 'My CV'} - Copy`
      });

      await fetchCVs();
      alert('CV duplicated successfully!');

    } catch (error) {
      console.error('Duplicate CV Error:', error);
      alert(error.response?.data?.message || 'Could not duplicate CV.');
    } finally {
      setDuplicating(null);
    }
  };

  return (
    <div className="cv-builder">
      <div className="page-head">
        <div>
          <span className="eyebrow">CAREER TOOLS</span>
          <h1>My CVs</h1>
          <p>Manage, edit and download your professional resumes.</p>
        </div>

        <button
          className="primary"
          type="button"
          onClick={() => navigate('/cv-builder')}
        >
          + Create New CV
        </button>
      </div>

      <div className="cv-library-header">
        <div>
          <h2>Your Resume Library</h2>
          <p>{savedCVs.length} saved CV(s)</p>
        </div>
      </div>

      {loading ? (
        <div className="panel cv-empty-state">Loading your CVs...</div>
      ) : savedCVs.length === 0 ? (
        <div className="panel cv-empty-state">
          <h2>No CVs Created Yet</h2>
          <p>Create your first professional CV and manage it here.</p>
          <button
            className="primary"
            type="button"
            onClick={() => navigate('/cv-builder')}
          >
            Create Your First CV
          </button>
        </div>
      ) : (
        <div className="cv-library-grid">
          {savedCVs.map(cv => (
            <div className="cv-library-card" key={cv._id}>
              <div className="cv-library-card-top">
                {cv.photo ? (
                  <img
                    src={cv.photo}
                    alt="Profile"
                    className="cv-library-photo"
                  />
                ) : (
                  <div className="cv-library-placeholder">
                    {(cv.fullName || 'C').charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="cv-library-info">
                  <h3>{cv.title || 'My Professional CV'}</h3>
                  <p>{cv.fullName || 'Unnamed'}</p>
                  <span>{cv.jobTitle || 'Professional Title'}</span>
                  <small>
                    Design: {(cv.template || 'aurora').toUpperCase()}
                  </small>
                </div>
              </div>

              <div className="cv-library-meta">
                <span>Last updated</span>
                <span>
                  {cv.updatedAt
                    ? new Date(cv.updatedAt).toLocaleDateString()
                    : 'Recently'}
                </span>
              </div>

              <div className="cv-library-actions">
                <button
                  type="button"
                  onClick={() => navigate(`/view-cv/${cv._id}`)}
                >
                  View / Download
                </button>

                <button
                  type="button"
                  onClick={() => navigate(`/edit-cv/${cv._id}`)}
                >
                  Edit
                </button>

                <button
                  type="button"
                  disabled={duplicating === cv._id}
                  onClick={() => duplicateCV(cv)}
                >
                  {duplicating === cv._id ? 'Duplicating...' : 'Duplicate'}
                </button>

                <button
                  type="button"
                  className="cv-delete-button"
                  onClick={() => deleteCV(cv._id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


function EditCV() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    template: 'aurora',
    fullName: '',
    jobTitle: '',
    email: '',
    phone: '',
    address: '',
    summary: '',
    education: '',
    experience: '',
    skills: '',
    projects: '',
    certifications: '',
    languages: '',
    sectionsOrder: [
  'summary',
  'experience',
  'education',
  'projects',
  'skills',
  'certifications',
  'languages'
]
  });

  const [photo, setPhoto] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const sectionLabels = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education',
  projects: 'Projects',
  skills: 'Skills',
  certifications: 'Certifications',
  languages: 'Languages'
};

const moveSection = (index, direction) => {
  setForm(prev => {
    const updatedOrder = [...prev.sectionsOrder];
    const newIndex = index + direction;

    if (newIndex < 0 || newIndex >= updatedOrder.length) {
      return prev;
    }

    [updatedOrder[index], updatedOrder[newIndex]] =
      [updatedOrder[newIndex], updatedOrder[index]];

    return {
      ...prev,
      sectionsOrder: updatedOrder
    };
  });
};

  useEffect(() => {
    const loadCV = async () => {
      try {
        const response = await api.get('/cvs');
        const cv = (response.data.cvs || []).find(item => item._id === id);

        if (!cv) {
          alert('CV not found.');
          navigate('/my-cvs');
          return;
        }

        setForm({
          title: cv.title || '',
          template: cv.template || 'aurora',
          fullName: cv.fullName || '',
          jobTitle: cv.jobTitle || '',
          email: cv.email || '',
          phone: cv.phone || '',
          address: cv.address || '',
          summary: cv.summary || '',
          education: cv.education || '',
          experience: cv.experience || '',
          skills: cv.skills || '',
          projects: cv.projects || '',
          certifications: cv.certifications || '',
          languages: cv.languages || '',
          sectionsOrder: cv.sectionsOrder?.length
  ? cv.sectionsOrder
  : [
      'summary',
      'experience',
      'education',
      'projects',
      'skills',
      'certifications',
      'languages'
    ]
        });

        setPhoto(cv.photo || '');

      } catch (error) {
        console.error(error);
        alert('Could not load CV.');
        navigate('/my-cvs');
      } finally {
        setLoading(false);
      }
    };

    loadCV();
  }, [id, navigate]);

  const updateField = (e) => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const uploadPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Image must be smaller than 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result);
    reader.readAsDataURL(file);
  };

  const saveChanges = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      await api.put(`/cvs/${id}`, {
        ...form,
        photo
      });

      alert('CV updated successfully.');
      navigate('/my-cvs');

    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Could not update CV.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="panel">Loading CV...</div>;
  }

  return (
    <div className="cv-builder">
      <div className="page-head">
        <div>
          <span className="eyebrow">CAREER TOOLS</span>
          <h1>Edit Your CV</h1>
          <p>Update your professional information and design.</p>
        </div>

        <button type="button" onClick={() => navigate('/my-cvs')}>
          Back to My CVs
        </button>
      </div>

      <form className="cv-form-panel" onSubmit={saveChanges}>
        <div className="panel">
          <h2>Personal Information</h2>
          <div className="cv-section-order">
  <h3>Arrange CV Sections</h3>
  <p>Move sections up or down to change their order in your CV.</p>

  {form.sectionsOrder.map((section, index) => (
    <div className="cv-section-order-item" key={section}>
      <span>{sectionLabels[section]}</span>

      <div>
        <button
          type="button"
          onClick={() => moveSection(index, -1)}
          disabled={index === 0}
          title="Move Up"
        >
          ↑
        </button>

        <button
          type="button"
          onClick={() => moveSection(index, 1)}
          disabled={index === form.sectionsOrder.length - 1}
          title="Move Down"
        >
          ↓
        </button>
      </div>
    </div>
  ))}
</div>

          <label className="cv-field">
            CV Title
            <input name="title" value={form.title} onChange={updateField} />
          </label>

          <div className="cv-photo-upload">
            {photo ? (
              <img src={photo} alt="Profile" className="cv-photo-circle" />
            ) : (
              <div className="cv-photo-circle">Photo</div>
            )}

            <label className="cv-field">
              Upload Profile Picture
              <input type="file" accept="image/*" onChange={uploadPhoto} />
            </label>
          </div>

          <div className="cv-template-selector">
            <span>Choose Your CV Design</span>

            {['minimal', 'modern', 'aurora'].map(template => (
              <button
                key={template}
                type="button"
                className={form.template === template ? 'active' : ''}
                onClick={() => setForm(prev => ({ ...prev, template }))}
              >
                {template.charAt(0).toUpperCase() + template.slice(1)}
              </button>
            ))}
          </div>

          {[
            ['fullName', 'Full Name'],
            ['jobTitle', 'Professional Title'],
            ['email', 'Email'],
            ['phone', 'Phone'],
            ['address', 'Address']
          ].map(([name, label]) => (
            <label className="cv-field" key={name}>
              {label}
              <input
                name={name}
                value={form[name]}
                onChange={updateField}
              />
            </label>
          ))}
        </div>

        <div className="panel">
          <h2>Professional Details</h2>

          {[
            ['summary', 'Professional Summary'],
            ['education', 'Education'],
            ['experience', 'Work Experience'],
            ['skills', 'Skills'],
            ['projects', 'Projects'],
            ['certifications', 'Certifications'],
            ['languages', 'Languages']
          ].map(([name, label]) => (
            <label className="cv-field" key={name}>
              {label}
              <textarea
                name={name}
                value={form[name]}
                onChange={updateField}
                rows={4}
              />
            </label>
          ))}
        </div>

        <div className="cv-edit-actions">
          <button type="button" onClick={() => navigate('/my-cvs')}>
            Cancel
          </button>

          <button type="submit" className="primary" disabled={saving}>
            {saving ? 'Saving Changes...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}


function ViewCV() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [cv, setCV] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState('aurora');
  const [savingTemplate, setSavingTemplate] = useState(false);

  useEffect(() => {
    const loadCV = async () => {
      try {
        const response = await api.get('/cvs');
        const selectedCV = (response.data.cvs || []).find(item => item._id === id);

        if (!selectedCV) {
          alert('CV not found.');
          navigate('/my-cvs');
          return;
        }

        setCV(selectedCV);
        setSelectedTemplate(selectedCV.template || 'aurora');

      } catch (error) {
        console.error(error);
        alert('Could not load CV.');
        navigate('/my-cvs');
      } finally {
        setLoading(false);
      }
    };

    loadCV();
  }, [id, navigate]);

  const changeTemplate = async (template) => {
    if (template === selectedTemplate || savingTemplate) return;

    try {
      setSavingTemplate(true);

      await api.put(`/cvs/${id}`, {
        template
      });

      setSelectedTemplate(template);
      setCV(prev => ({ ...prev, template }));

    } catch (error) {
      console.error(error);
      alert('Could not save CV design.');
    } finally {
      setSavingTemplate(false);
    }
  };

  const downloadPDF = async () => {
    const element = document.getElementById('cv-print-area');

    if (!element || !cv) {
      alert('CV preview not found.');
      return;
    }

    try {
      await html2pdf()
        .set({
          margin: 10,
          filename: `${(cv.fullName || 'Professional-CV').replace(/[^\w-]+/g, '-')}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff'
          },
          jsPDF: {
            unit: 'mm',
            format: 'a4',
            orientation: 'portrait'
          },
          pagebreak: {
            mode: ['css', 'legacy']
          }
        })
        .from(element)
        .save();

    } catch (error) {
      console.error('PDF Download Error:', error);
      alert('PDF download failed.');
    }
  };

  if (loading) {
    return <div className="panel">Loading your CV...</div>;
  }

  if (!cv) return null;

  const sections = [
    ['Professional Summary', cv.summary],
    ['Work Experience', cv.experience],
    ['Education', cv.education],
    ['Projects', cv.projects],
    ['Skills', cv.skills],
    ['Certifications', cv.certifications],
    ['Languages', cv.languages]
  ];

  return (
    <div className="cv-view-page">
      <div className="cv-template-selector no-print">
        <span>Choose CV Design</span>

        {['minimal', 'modern', 'aurora'].map(template => (
          <button
            key={template}
            type="button"
            disabled={savingTemplate}
            className={selectedTemplate === template ? 'active' : ''}
            onClick={() => changeTemplate(template)}
          >
            {template.charAt(0).toUpperCase() + template.slice(1)}
          </button>
        ))}

        {savingTemplate && <small>Saving design...</small>}
      </div>

      <div className="cv-view-toolbar no-print">
        <div>
          <span className="eyebrow">CAREER TOOLS</span>
          <h1>CV Preview</h1>
          <p>Your professional resume is ready.</p>
        </div>

        <div className="cv-view-buttons">
          <button type="button" onClick={() => navigate(`/edit-cv/${id}`)}>
            Edit CV
          </button>

          <button type="button" onClick={() => navigate('/my-cvs')}>
            My CVs
          </button>

          <button
            type="button"
            className="cv-download-button"
            onClick={downloadPDF}
          >
            Download PDF
          </button>
        </div>
      </div>

      <article
        className={`cv-a4-paper cv-template-${selectedTemplate}`}
        id="cv-print-area"
      >
        <header className="cv-a4-header">
          <div className="cv-a4-person">
            <h1>{cv.fullName || 'Your Name'}</h1>
            <h2>{cv.jobTitle || 'Professional Title'}</h2>

            <div className="cv-a4-contact">
              {cv.email && <span>{cv.email}</span>}
              {cv.phone && <span>{cv.phone}</span>}
              {cv.address && <span>{cv.address}</span>}
            </div>
          </div>

          {cv.photo && (
            <img
              src={cv.photo}
              alt="Profile"
              className="cv-a4-photo"
            />
          )}
        </header>

        <div className="cv-a4-body">
          {sections.map(([heading, content]) => (
            content?.trim() && (
              <section className="cv-a4-section" key={heading}>
                <h3>{heading}</h3>
                <p>{content}</p>
              </section>
            )
          ))}

          {!sections.some(([, content]) => content?.trim()) && (
            <p className="cv-a4-empty">
              Add your professional details using the Edit CV option.
            </p>
          )}
        </div>

        <footer className="cv-a4-footer">
          {cv.fullName || 'Professional CV'}
        </footer>
      </article>

      <div className="cv-view-bottom no-print">
        <button
          type="button"
          onClick={downloadPDF}
          className="cv-download-button"
        >
          Download Your CV as PDF
        </button>
      </div>
    </div>
  );
}


function Shell(){
const {user,setUser}=useAuth(),
nav=useNavigate(),
loc=useLocation(),
[mobile,setMobile]=useState(false),
[search,setSearch]=useState(''),
[darkMode,setDarkMode]=useState(
  localStorage.getItem('dp_theme') === 'dark'
);
const [showNotifications, setShowNotifications] = useState(false);

const [notifications, setNotifications] = useState(() => {
  const saved = localStorage.getItem('dp_notifications');

  return saved ? JSON.parse(saved) : [
    {
      id: 1,
      title: 'Welcome to DevPortfolio',
      message: 'Your workspace is ready.',
      read: false
    },
    {
      id: 2,
      title: 'CV Builder',
      message: 'You can now create your professional CV.',
      read: false
    },
    {
      id: 3,
      title: 'Profile',
      message: 'Keep your portfolio profile updated.',
      read: true
    }
  ];
});
const unreadCount = notifications.filter(
  item => !item.read
).length;
useEffect(() => {
  localStorage.setItem(
    'dp_notifications',
    JSON.stringify(notifications)
  );
}, [notifications]);

const markAsRead = (id) => {
  setNotifications(prev =>
    prev.map(item =>
      item.id === id ? { ...item, read: true } : item
    )
  );
};

const markAllAsRead = () => {
  setNotifications(prev =>
    prev.map(item => ({ ...item, read: true }))
  );
};
 const active=navItems.find(x=>x[1]===loc.pathname)?.[0]||'Overview';
 const searchItems = [
  ...navItems.map(([label, path]) => ({
    label,
    path,
    type: 'Page'
  }))
];
const filteredSearchItems = search.trim()
  ? searchItems.filter(item =>
      item.label.toLowerCase().includes(search.toLowerCase())
    )
  : [];
 const logout=()=>{localStorage.removeItem('dp_token');setUser(null);nav('/login');};

 return (
<div className={`app-shell ${darkMode ? 'dark-mode' : 'light-mode'}`}>
   <aside className={`sidebar ${mobile?'mobile-open':''}`}>
    <div className="side-brand">
     <span className="brand-mark">✦</span> devportfolio
     <button className="mobile-close" onClick={()=>setMobile(false)}><X/></button>
    </div>

    <div className="side-label">WORKSPACE</div>

    <div className="user-mini">
     <Avatar user={user}/>
     <div>
      <b>{user?.name}</b>
      <small>Personal workspace</small>
     </div>
    </div>

    <nav>
     {navItems.map(([label,path,Icon])=>(
      <NavLink
       onClick={()=>setMobile(false)}
       key={path}
       to={path}
       className={({isActive})=>isActive?'nav-link active':'nav-link'}
      >
       <Icon size={16}/>{label}
      </NavLink>
     ))}
    </nav>

    <div className="side-bottom">
     <div className="api-status">
      <span/> API connected
      <small>MongoDB-backed workspace</small>
     </div>

     <div className="side-user">
      <Avatar user={user}/>
      <span>{user?.name}</span>
      <button title="Sign out" onClick={logout}><LogOut size={16}/></button>
     </div>
    </div>
   </aside>

   <main className="main-area">
    <header className="topbar">
     <button className="mobile-menu" onClick={()=>setMobile(true)}><Menu/></button>

     <span className="crumb">Workspace / <b>{active}</b></span>

     <div className="top-actions">
     
<div className="searchbox">
  <Search size={15}/>

  <input
    placeholder="Search pages..."
    value={search}
    onChange={e => setSearch(e.target.value)}
  />

  {search.trim() && (
    <div className="search-results">
      {filteredSearchItems.length > 0 ? (
        filteredSearchItems.map(item => (
          <button
            key={item.path}
            type="button"
            onClick={() => {
              nav(item.path);
              setSearch('');
            }}
          >
            <span>{item.label}</span>
            <small>{item.type}</small>
          </button>
        ))
      ) : (
        <p>No results found.</p>
      )}
    </div>
  )}
</div>


     <div className="notification-wrap">
  <button
    className="icon-btn notification-bell"
    title="Notifications"
    onClick={() => setShowNotifications(prev => !prev)}
  >
    <Bell size={17}/>

    {unreadCount > 0 && (
      <span className="notification-count">
        {unreadCount}
      </span>
    )}
  </button>

  {showNotifications && (
    <div className="notification-dropdown">
      <div className="notification-header">
        <strong>Notifications</strong>

        {unreadCount > 0 && (
          <button type="button" onClick={markAllAsRead}>
            Mark all as read
          </button>
        )}
      </div>

      {notifications.map(item => (
        <button
          type="button"
          key={item.id}
          className={`notification-item ${item.read ? 'read' : 'unread'}`}
          onClick={() => markAsRead(item.id)}
        >
          <span className="notification-dot"/>

          <span className="notification-content">
            <strong>{item.title}</strong>
            <small>{item.message}</small>
          </span>
        </button>
      ))}
    </div>
  )}
</div>
      <button
  className="icon-btn"
  title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
  onClick={() => {
    const nextMode = !darkMode;
    setDarkMode(nextMode);
    localStorage.setItem('dp_theme', nextMode ? 'dark' : 'light');
  }}
>
  {darkMode ? <Sun size={17}/> : <Moon size={17}/>}
</button>
      <Avatar user={user}/>
     </div>
    </header>

    <div className="page-wrap">
     
<Routes>
  <Route path="/dashboard" element={<Dashboard user={user}/>}/>
  <Route path="/profile" element={<Profile user={user}/>}/>
  <Route path="/projects" element={<ManagePage type="project" title="Projects" subtitle="Create, update and organize your portfolio projects."/>}/>
  <Route path="/skills" element={<ManagePage type="skill" title="Skills & expertise" subtitle="Showcase your strengths and proficiency."/>}/>
  <Route path="/experience" element={<ManagePage type="experience" title="Experience" subtitle="Highlight your professional journey."/>}/>
  <Route path="/education" element={<ManagePage type="education" title="Education" subtitle="Add your academic background and qualifications."/>}/>
  <Route path="/templates" element={<Templates/>}/>

  <Route path="/cv-builder" element={<CVBuilder user={user}/>}/>
  <Route path="/my-cvs" element={<MyCVs/>}/>
  <Route path="/edit-cv/:id" element={<EditCV/>}/>
  <Route path="/view-cv/:id" element={<ViewCV/>}/>

  <Route path="/messages" element={<ManagePage type="message" title="Messages & inquiries" subtitle="Keep track of collaboration requests and messages."/>}/>
<Route
  path="/settings"
  element={
    <SettingsPage
      darkMode={darkMode}
      setDarkMode={setDarkMode}
    />
  }
/>
  <Route path="*" element={<Navigate to="/dashboard"/>}/>
</Routes>
    </div>
   </main>
  </div>
 );
}
function PageHead({eyebrow,title,subtitle,action}){return <div className="page-head"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>}

function Dashboard({user}){
  const { selectedTemplate } = useAuth();
  const [items,setItems]=useState([]), [loading,setLoading]=useState(true);

  useEffect(()=>{api.get('/items').then(r=>setItems(r.data)).catch(()=>{}).finally(()=>setLoading(false));},[]);
  const count=t=>items.filter(i=>i.type===t).length;

  return <div className={`dashboard-theme theme-${selectedTemplate.toLowerCase()}`}>
    <PageHead eyebrow="GOOD TO SEE YOU AGAIN" title={`Welcome back, ${user?.name?.split(' ')[0]||'there'}!`} subtitle="Your professional story, organized in one place." action={<NavLink className="primary button-link" to="/profile">Edit profile</NavLink>}/>

    <div className="stats-grid">
      <Stat icon={Eye} label="Portfolio views" value="12,840" hint="↑ 12% this month" tone="purple"/>
      <Stat icon={TrendingUp} label="Project impressions" value="8,492" hint="↑ 8% this month" tone="blue"/>
      <Stat icon={FolderKanban} label="Projects" value={count('project')} hint="Your work" tone="green"/>
      <Stat icon={MessageSquare} label="Unread messages" value={count('message')} hint="Inquiries" tone="orange"/>
    </div>

    <div className="dashboard-grid">
      <section className="panel activity-panel">
        <div className="panel-head">
          <div><h3>Portfolio activity</h3><p>Weekly profile views and visits</p></div>
          <span className="muted-tag">Last 7 days</span>
        </div>
        <div className="chart">
          <svg viewBox="0 0 600 180" preserveAspectRatio="none">
            <path d="M0 135 L75 95 L150 118 L225 70 L300 90 L375 35 L450 48 L525 15 L600 28" fill="none" stroke="#7666e8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M0 135 L75 95 L150 118 L225 70 L300 90 L375 35 L450 48 L525 15 L600 28 L600 180 L0 180Z" fill="url(#fill)" opacity=".14"/>
            <defs>
              <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="#7666e8"/>
                <stop offset="1" stopColor="#fff"/>
              </linearGradient>
            </defs>
          </svg>
          <div className="chart-days">
            <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
          </div>
        </div>
      </section>

      <section className="panel strength">
        <h3>Profile strength</h3>
        <p>Keep your profile complete</p>
        <div className="ring"><b>86%</b></div>
        <strong>You're building momentum</strong>
        <small>Add projects and skills to complete your profile</small>
      </section>
    </div>

    <section className="section-block">
      <div className="section-title">
        <div><span className="eyebrow">SHOW WHAT YOU BUILD</span><h2>Projects</h2><p>Create, update and organize your portfolio projects.</p></div>
        <NavLink to="/projects" className="primary button-link"><Plus size={15}/> Add project</NavLink>
      </div>
      <div className="project-grid">
        <ProjectCard title="DevPortfolio Builder" desc="A personal portfolio workspace." color="lavender" tags="React · Node.js · MongoDB"/>
        <ProjectCard title="Task Manager" desc="Organize tasks and improve productivity." color="sky" tags="JavaScript · API · CSS"/>
        <ProjectCard title="Brand Identity Design" desc="Visual identity and brand assets." color="peach" tags="Figma · Illustrator"/>
      </div>
    </section>

    <section className="section-block">
      <div className="section-title">
        <div><span className="eyebrow">YOUR TOOLKIT</span><h2>Skills & expertise</h2><p>Showcase your strengths and proficiency.</p></div>
        <NavLink to="/skills" className="primary button-link"><Plus size={15}/> Add skill</NavLink>
      </div>
      <div className="skills-preview">
        {['React.js','JavaScript','HTML & CSS','Node.js','Python','Figma'].map((s,i)=><div className="skill-bar" key={s}>
          <div><b>{s}</b><span>{[90,95,92,78,70,84][i]}%</span></div>
          <div className="progress"><i style={{width:[90,95,92,78,70,84][i]+'%'}}/></div>
        </div>)}
      </div>
    </section>

    <section className="section-block">
      <div className="section-title">
        <div><span className="eyebrow">THE JOURNEY</span><h2>Experience & Education</h2></div>
      </div>
      <div className="two-cards">
        <div className="simple-card"><b>Graphic Designer</b><p>Freelance · 2022 – Present</p><NavLink to="/experience">View & edit details <ChevronRight size={13}/></NavLink></div>
        <div className="simple-card"><b>Software Engineering Technology</b><p>University · In progress</p><NavLink to="/education">View & edit details <ChevronRight size={13}/></NavLink></div>
      </div>
    </section>

    <section className="section-block">
      <div className="section-title">
        <div><span className="eyebrow">MAKE IT YOURS</span><h2>Portfolio templates</h2></div>
        <NavLink to="/templates" className="text-link">Browse all <ChevronRight size={14}/></NavLink>
      </div>
      <Templates compact/>
    </section>
  </div>;
}
function Stat({icon:Icon,label,value,hint,tone}){return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={17}/></div><span>{label}</span><strong>{value}</strong><small>{hint}</small></div>}
function ProjectCard({title,desc,color,tags}){return <div className="project-card"><div className={`project-art ${color}`}><span>▢</span></div><b>{title}</b><p>{desc}</p><small>{tags}</small></div>}

function Field({ label, name, value, placeholder, required = false, onChange }) {
  return (
    <label className="form-field">
      {label}
      <input
        value={value ?? ''}
        placeholder={placeholder || label}
        required={required}
        onChange={onChange}
      />
    </label>
  );
}


function ManagePage({ type, title, subtitle }) {
  const emptyForm = {
    title: '',
    description: '',
    extra: '',
    image: '',
    imageFile: null,
    technologies: '',
    liveUrl: '',
    githubUrl: '',
    category: '',
    percentage: 0,
    level: '',
    company: '',
    employmentType: '',
    startDate: '',
    endDate: '',
    currentlyWorking: false,
    institution: '',
    degree: '',
    grade: '',
    startYear: '',
    graduationYear: ''
  };

  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [show, setShow] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      const response = await api.get('/items');
      setItems(response.data.filter(item => item.type === type));
    } catch (err) {
      setError('Unable to load items.');
    }
  };

  useEffect(() => {
    load();
  }, [type]);

  const update = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const resetForm = () => {
    setForm({ ...emptyForm });
    setEditingId(null);
    setShow(false);
    setError('');
  };

  const saveItem = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let uploadedImage = form.image;

      if (type === 'project' && form.imageFile) {
        const imageData = new FormData();
        imageData.append('image', form.imageFile);

        const response = await api.post('/upload', imageData);
        uploadedImage = response.data.imageUrl;
      }

      const payload = {
        title: form.title,
        description: form.description,
        extra: form.extra,
        image: uploadedImage,
        technologies: form.technologies
          .split(',')
          .map(value => value.trim())
          .filter(Boolean),
        liveUrl: form.liveUrl,
        githubUrl: form.githubUrl,
        category: form.category,
        percentage: Number(form.percentage),
        level: form.level,
        company: form.company,
        employmentType: form.employmentType,
        startDate: form.startDate,
        endDate: form.endDate,
        currentlyWorking: form.currentlyWorking,
        institution: form.institution,
        degree: form.degree,
        grade: form.grade,
        startYear: form.startYear,
        graduationYear: form.graduationYear,
        type
      };

      if (editingId) {
        await api.put(`/items/${editingId}`, payload);
      } else {
        await api.post('/items', payload);
      }

      resetForm();
      await load();

    } catch (err) {
      setError(
        err.response?.data?.message || 'Could not save item.'
      );
    } finally {
      setLoading(false);
    }
  };

  const editItem = (item) => {
    setForm({
      ...emptyForm,
      ...item,
      imageFile: null,
      technologies: Array.isArray(item.technologies)
        ? item.technologies.join(', ')
        : ''
    });

    setEditingId(item._id);
    setShow(true);
    setError('');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteItem = async (id) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;

    try {
      await api.delete(`/items/${id}`);
      await load();
    } catch (err) {
      setError('Could not delete item.');
    }
  };

  return (
    <>
      <PageHead
        eyebrow="YOUR WORKSPACE"
        title={title}
        subtitle={subtitle}
        action={
          <button
            className="primary"
            onClick={() => {
              resetForm();
              setShow(true);
            }}
          >
            <Plus size={16} /> Add {type}
          </button>
        }
      />

      {error && <div className="error">{error}</div>}

      {show && (
        <form className="panel add-form" onSubmit={saveItem}>
          <h3>{editingId ? `Edit ${type}` : `Add new ${type}`}</h3>

          {type === 'project' && (
            <>
              <Field
                label="Project Name"
                name="title"
                value={form.title}
                required
                onChange={e => update('title', e.target.value)}
              />

              <label className="form-field">
                Project Description
                <textarea
                  required
                  placeholder="Describe your project, its purpose and features..."
                  value={form.description}
                  onChange={e => update('description', e.target.value)}
                />
              </label>

              <label className="form-field">
                Project Image Upload

                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={e =>
                    update('imageFile', e.target.files?.[0] || null)
                  }
                />

                {form.imageFile && (
                  <small>{form.imageFile.name}</small>
                )}

                {form.image && (
                  <img
                    src={form.image}
                    alt="Project Preview"
                    style={{
                      width: '150px',
                      height: '100px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      marginTop: '10px'
                    }}
                  />
                )}
              </label>

              <Field
                label="Technologies Used"
                name="technologies"
                value={form.technologies}
                placeholder="React, Node.js, MongoDB"
                onChange={e => update('technologies', e.target.value)}
              />

              <Field
                label="Live Demo URL"
                name="liveUrl"
                value={form.liveUrl}
                placeholder="https://your-project.com"
                onChange={e => update('liveUrl', e.target.value)}
              />

              <Field
                label="GitHub Repository URL"
                name="githubUrl"
                value={form.githubUrl}
                placeholder="https://github.com/username/project"
                onChange={e => update('githubUrl', e.target.value)}
              />
            </>
          )}

          {type === 'skill' && (
            <>
              <Field label="Skill Name" name="title" value={form.title}
                required onChange={e => update('title', e.target.value)} />

              <Field label="Skill Category" name="category"
                value={form.category}
                placeholder="Frontend, Backend, Design..."
                onChange={e => update('category', e.target.value)} />

              <label className="form-field">
                Skill Description
                <textarea
                  value={form.description}
                  onChange={e => update('description', e.target.value)}
                />
              </label>

              <label className="form-field">
                Proficiency: {form.percentage}%
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={form.percentage}
                  onChange={e => update('percentage', e.target.value)}
                />
              </label>

              <label className="form-field">
                Experience Level
                <select value={form.level}
                  onChange={e => update('level', e.target.value)}>
                  <option value="">Select level</option>
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                  <option>Expert</option>
                </select>
              </label>
            </>
          )}

          {type === 'experience' && (
            <>
              <Field label="Job Title" name="title" value={form.title}
                required onChange={e => update('title', e.target.value)} />

              <Field label="Company Name" name="company" value={form.company}
                required onChange={e => update('company', e.target.value)} />

              <label className="form-field">
                Employment Type
                <select value={form.employmentType}
                  onChange={e => update('employmentType', e.target.value)}>
                  <option value="">Select employment type</option>
                  <option>Full-time</option>
                  <option>Part-time</option>
                  <option>Internship</option>
                  <option>Freelance</option>
                  <option>Contract</option>
                </select>
              </label>

              <Field label="Start Date" name="startDate"
                value={form.startDate}
                onChange={e => update('startDate', e.target.value)} />

              <Field label="End Date" name="endDate"
                value={form.endDate}
                onChange={e => update('endDate', e.target.value)} />

              <label>
                <input
                  type="checkbox"
                  checked={form.currentlyWorking}
                  onChange={e => update('currentlyWorking', e.target.checked)}
                />
                Currently working here
              </label>

              <label className="form-field">
                Responsibilities & Description
                <textarea
                  value={form.description}
                  onChange={e => update('description', e.target.value)}
                />
              </label>
            </>
          )}

          {type === 'education' && (
            <>
              <Field label="Degree / Qualification" name="title"
                value={form.title} required
                onChange={e => update('title', e.target.value)} />

              <Field label="Institute Name" name="institution"
                value={form.institution} required
                onChange={e => update('institution', e.target.value)} />

              <Field label="Degree Details" name="degree"
                value={form.degree}
                onChange={e => update('degree', e.target.value)} />

              <Field label="Grade / CGPA" name="grade"
                value={form.grade}
                onChange={e => update('grade', e.target.value)} />

              <Field label="Start Year" name="startYear"
                value={form.startYear}
                onChange={e => update('startYear', e.target.value)} />

              <Field label="Graduation Year" name="graduationYear"
                value={form.graduationYear}
                onChange={e => update('graduationYear', e.target.value)} />

              <label className="form-field">
                Education Description
                <textarea
                  value={form.description}
                  onChange={e => update('description', e.target.value)}
                />
              </label>
            </>
          )}

          {type === 'message' && (
            <>
              <Field label="Title" name="title" value={form.title}
                required onChange={e => update('title', e.target.value)} />

              <label className="form-field">
                Description
                <textarea
                  value={form.description}
                  onChange={e => update('description', e.target.value)}
                />
              </label>
            </>
          )}

          <div className="form-actions">
            <button type="button" className="secondary" onClick={resetForm}>
              Cancel
            </button>

            <button className="primary" disabled={loading}>
              {loading
                ? 'Please wait...'
                : editingId
                  ? 'Update'
                  : `Save ${type}`}
            </button>
          </div>
        </form>
      )}

      <div className="items-list">
        {items.length === 0 ? (
          <div className="empty panel">
            <div className="empty-icon"><Sparkles /></div>
            <h3>Nothing here just yet</h3>
            <p>Add your first {type} to start building your portfolio.</p>

            <button className="primary" onClick={() => {
              resetForm();
              setShow(true);
            }}>
              <Plus size={15} /> Add {type}
            </button>
          </div>
        ) : (
          items.map(item => (
            <article className="item-card" key={item._id}>
              {type === 'project' && item.image ? (
                <img
                  src={item.image}
                  alt={item.title}
                  style={{
                    width: 90,
                    height: 70,
                    objectFit: 'cover',
                    borderRadius: 8
                  }}
                />
              ) : (
                <div className="item-symbol"><FileText /></div>
              )}

              <div className="item-content">
                <b>{item.title}</b>

                {type === 'experience' && <small>{item.company}</small>}
                {type === 'education' && <small>{item.institution}</small>}

                <p>{item.description}</p>

                {type === 'skill' && (
                  <small>{item.percentage || 0}% · {item.level}</small>
                )}

                {type === 'project' && (
                  <>
                    <small>
                      {Array.isArray(item.technologies)
                        ? item.technologies.join(' · ')
                        : ''}
                    </small>

                    {item.liveUrl && (
                      <p>
                        <a href={item.liveUrl} target="_blank" rel="noreferrer">
                          Live Demo
                        </a>
                      </p>
                    )}

                    {item.githubUrl && (
                      <p>
                        <a href={item.githubUrl} target="_blank" rel="noreferrer">
                          GitHub
                        </a>
                      </p>
                    )}
                  </>
                )}
              </div>

              <button type="button" className="icon-btn"
                onClick={() => editItem(item)} title="Edit">
                <Pencil size={16} />
              </button>

              <button type="button" className="icon-btn danger"
                onClick={() => deleteItem(item._id)} title="Delete">
                <Trash2 size={16} />
              </button>
            </article>
          ))
        )}
      </div>
    </>
  );
}

function Profile({ user }) {
  const { setUser } = useAuth();

  const [form, setForm] = useState({
    firstName: user?.firstName || user?.name?.split(' ')[0] || '',
    lastName: user?.lastName || user?.name?.split(' ').slice(1).join(' ') || '',
    email: user?.email || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    socialLinks: {
      facebook: user?.socialLinks?.facebook || '',
      x: user?.socialLinks?.x || '',
      linkedin: user?.socialLinks?.linkedin || '',
      instagram: user?.socialLinks?.instagram || ''
    }
  });

  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState(user?.profileImage || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setForm({
      firstName: user?.firstName || user?.name?.split(' ')[0] || '',
      lastName: user?.lastName || user?.name?.split(' ').slice(1).join(' ') || '',
      email: user?.email || '',
      phone: user?.phone || '',
      bio: user?.bio || '',
      socialLinks: {
        facebook: user?.socialLinks?.facebook || '',
        x: user?.socialLinks?.x || '',
        linkedin: user?.socialLinks?.linkedin || '',
        instagram: user?.socialLinks?.instagram || ''
      }
    });

    setPreview(user?.profileImage || '');
  }, [user]);

  const updateField = (field, value) => {
    setForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const updateSocial = (field, value) => {
    setForm(prev => ({
      ...prev,
      socialLinks: {
        ...prev.socialLinks,
        [field]: value
      }
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Only JPG and PNG images are allowed.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5MB.');
      return;
    }

    setError('');
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');
    setLoading(true);

    try {
      // Upload profile picture first
      if (imageFile) {
        const formData = new FormData();
        formData.append('image', imageFile);

        await api.post('/profile/avatar', formData);
      }

      // Save personal information
      const response = await api.put('/auth/me', {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        bio: form.bio.trim(),
        socialLinks: form.socialLinks
      });

      setUser(response.data.user);
      setImageFile(null);
      setPreview(response.data.user.profileImage || '');

      setSuccess('Profile updated successfully.');

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to update profile. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setForm({
      firstName: user?.firstName || user?.name?.split(' ')[0] || '',
      lastName: user?.lastName || user?.name?.split(' ').slice(1).join(' ') || '',
      email: user?.email || '',
      phone: user?.phone || '',
      bio: user?.bio || '',
      socialLinks: {
        facebook: user?.socialLinks?.facebook || '',
        x: user?.socialLinks?.x || '',
        linkedin: user?.socialLinks?.linkedin || '',
        instagram: user?.socialLinks?.instagram || ''
      }
    });

    setImageFile(null);
    setPreview(user?.profileImage || '');
    setError('');
    setSuccess('');
  };

  return (
    <>
      <PageHead
        eyebrow="YOUR IDENTITY"
        title="Edit Personal Information"
        subtitle="Manage your profile and personal details."
      />

      <div className="panel profile-panel">
        <Avatar
          user={{ ...user, profileImage: preview }}
          className="profile-avatar"
        />

        <div>
          <h2>{user?.name}</h2>
          <p>{user?.email}</p>
          <span className="status-chip">
            <CheckCircle2 size={13} /> Account active
          </span>
        </div>
      </div>

      <form className="panel info-panel" onSubmit={handleSave}>
        <h3>Personal Information</h3>
        <p>Update your personal and professional details.</p>

        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        <div className="profile-upload">
          <Avatar
            user={{ ...user, profileImage: preview }}
            className="profile-avatar"
          />

          <div>
            <label className="primary upload-button">
              <Upload size={15} /> Change Picture
              <input
                type="file"
                accept="image/jpeg,image/png"
                hidden
                onChange={handleImageChange}
              />
            </label>
            <small>JPG or PNG. Maximum 5MB.</small>
          </div>
        </div>

        <div className="profile-fields-grid">
          <div>
            <label>First Name</label>
            <input
              value={form.firstName}
              onChange={e => updateField('firstName', e.target.value)}
              placeholder="First name"
              required
            />
          </div>

          <div>
            <label>Last Name</label>
            <input
              value={form.lastName}
              onChange={e => updateField('lastName', e.target.value)}
              placeholder="Last name"
            />
          </div>

          <div>
            <label>Email Address</label>
            <input
              type="email"
              value={form.email}
              onChange={e => updateField('email', e.target.value)}
              placeholder="Email address"
              required
            />
          </div>

          <div>
            <label>Phone Number</label>
            <input
              type="tel"
              value={form.phone}
              onChange={e => updateField('phone', e.target.value)}
              placeholder="Phone number"
            />
          </div>
        </div>

        <div className="profile-bio">
          <label>About Me / Bio</label>
          <textarea
            rows="5"
            value={form.bio}
            onChange={e => updateField('bio', e.target.value)}
            placeholder="Write something about yourself..."
          />
        </div>

<div className="social-links-section">
  <h3>Social Media Links</h3>

  <div className="profile-fields-grid">

    <div>
      <label>Facebook</label>
      <input
        type="url"
        value={form.socialLinks.facebook}
        onChange={e => updateSocial('facebook', e.target.value)}
        placeholder="https://facebook.com/yourprofile"
      />
    </div>

    <div>
      <label>X (Twitter)</label>
      <input
        type="url"
        value={form.socialLinks.x}
        onChange={e => updateSocial('x', e.target.value)}
        placeholder="https://x.com/yourprofile"
      />
    </div>

    <div>
      <label>LinkedIn</label>
      <input
        type="url"
        value={form.socialLinks.linkedin}
        onChange={e => updateSocial('linkedin', e.target.value)}
        placeholder="https://linkedin.com/in/yourprofile"
      />
    </div>

    <div>
      <label>Instagram</label>
      <input
        type="url"
        value={form.socialLinks.instagram}
        onChange={e => updateSocial('instagram', e.target.value)}
        placeholder="https://instagram.com/yourprofile"
      />
    </div>

  </div>
</div>

<div className="form-actions">
  <button
    type="button"
    className="secondary"
    onClick={handleCancel}
    disabled={loading}
  >
    Cancel
  </button>

  <button
    type="submit"
    className="primary"
    disabled={loading}
  >
    {loading ? 'Saving...' : 'Save Changes'}
  </button>
</div>
</form>
</>
);
}

function Templates({compact=false}) {
  const { selectedTemplate, setSelectedTemplate } = useAuth();

  const data = [
    ['Aurora', 'Clean & expressive', 'lavender'],
    ['Minimal', 'Clean & focused', 'sky'],
    ['Developer', 'Code first portfolio', 'mint']
  ];

  return (
    <div className={`template-grid ${compact ? 'compact' : ''}`}>
      {data.map(([name, desc, color]) => (
        <button
          key={name}
          onClick={() => {
            setSelectedTemplate(name);
            localStorage.setItem('dp_template', name);
          }}
          className={`template-card ${selectedTemplate === name ? 'chosen' : ''}`}
        >
          <div className={`template-thumb ${color}`}></div>

          <div>
            <b>{name}</b>
            <p>{desc}</p>
            <small>
              {selectedTemplate === name ? '✓ Selected' : 'Use template'}
            </small>
          </div>
        </button>
      ))}
    </div>
  );
}


function SettingsPage({ darkMode, setDarkMode }) {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const updateField = (field, value) => {
    setForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.newPassword !== form.confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    if (form.newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    try {
      setLoading(true);

      const response = await api.put('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword
      });

      setSuccess(response.data.message);

      setForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not change password.'
      );
    } finally {
      setLoading(false);
    }
  };

  const changeTheme = (mode) => {
    const isDark = mode === 'dark';
    setDarkMode(isDark);
    localStorage.setItem('dp_theme', mode);
  };

  return (
    <>
      <PageHead
        eyebrow="PREFERENCES"
        title="Workspace settings"
        subtitle="Manage your account and workspace preferences."
      />

      <div className="panel settings-panel">
        <h3>Appearance Settings</h3>
        <p>Choose your preferred dashboard theme.</p>

        <div className="theme-options">
          <button
            type="button"
            className={!darkMode ? 'theme-option selected' : 'theme-option'}
            onClick={() => changeTheme('light')}
          >
            <Sun size={20} />
            <span>Light Mode</span>
          </button>

          <button
            type="button"
            className={darkMode ? 'theme-option selected' : 'theme-option'}
            onClick={() => changeTheme('dark')}
          >
            <Moon size={20} />
            <span>Dark Mode</span>
          </button>
        </div>
      </div>

      <div className="panel settings-panel">
        <h3>Account & Security</h3>

        <div className="info-row">
          <span>Authentication</span>
          <b>JWT enabled</b>
        </div>

        <div className="info-row">
          <span>Database</span>
          <b>MongoDB</b>
        </div>

        <div className="info-row">
          <span>Password Storage</span>
          <b>bcrypt hashed</b>
        </div>

        <p className="settings-help">
          Your session is stored in this browser.
          Sign out from the left sidebar when using a shared device.
        </p>
      </div>

      <form
        className="panel settings-panel"
        onSubmit={handlePasswordChange}
      >
        <h3>Change Password</h3>
        <p>Update your account password securely.</p>

        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        <label className="cv-field">
          Current Password
          <input
            type="password"
            value={form.currentPassword}
            onChange={e => updateField('currentPassword', e.target.value)}
            required
          />
        </label>

        <label className="cv-field">
          New Password
          <input
            type="password"
            value={form.newPassword}
            onChange={e => updateField('newPassword', e.target.value)}
            minLength={6}
            required
          />
        </label>

        <label className="cv-field">
          Confirm New Password
          <input
            type="password"
            value={form.confirmPassword}
            onChange={e => updateField('confirmPassword', e.target.value)}
            minLength={6}
            required
          />
        </label>

        <button
          type="submit"
          className="primary"
          disabled={loading}
        >
          {loading ? 'Updating...' : 'Change Password'}
        </button>
      </form>
    </>
  );
}
export default App;