import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import Loading from './Loading';
import { FaCertificate, FaDownload, FaUser, FaGraduationCap, FaEye } from 'react-icons/fa';

const CertificateGenerator = () => {
  const [completedCourses, setCompletedCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [studentName, setStudentName] = useState('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [generatedCertificate, setGeneratedCertificate] = useState(null);
  const [viewingPdf, setViewingPdf] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const { user, token } = useAuth(); // Token from AuthContext
  const navigate = useNavigate();

  useEffect(() => {
    fetchCompletedCourses();
    if (user?.name) setStudentName(user.name);
  }, [user]);

  const fetchCompletedCourses = async () => {
    try {
      const response = await axios.get('/api/courses/user/completed', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCompletedCourses(response.data);
    } catch (error) {
      toast.error('Failed to fetch completed courses');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateCertificate = async (e) => {
    e.preventDefault();
    if (!selectedCourse || !studentName.trim()) {
      toast.error('Please select a course and enter your name');
      return;
    }

    setGenerating(true);
    try {
      const response = await axios.post(
        '/api/certificates/generate',
        { courseId: selectedCourse, studentName: studentName.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success('Certificate generated successfully!');

      setGeneratedCertificate({
        certificateId: response.data.certificateId,
        courseTitle: completedCourses.find(c => c.courseId._id === selectedCourse)?.courseId.title || 'Certificate'
      });
    } catch (error) {
      console.error('Certificate generation error:', error);
      toast.error(error.response?.data?.message || 'Failed to generate certificate');
    } finally {
      setGenerating(false);
    }
  };

  // Download PDF
  const handleDownloadCertificate = async () => {
    if (!generatedCertificate) return;

    try {
      const response = await axios.get(
        `/api/certificates/download/${generatedCertificate.certificateId}`,
        {
          responseType: 'blob',
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${generatedCertificate.courseTitle}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Download certificate error:', err);
      toast.error('Failed to download certificate');
    }
  };

  // View PDF in modal
  const handleViewCertificate = async () => {
    if (!generatedCertificate) return;

    try {
      const response = await axios.get(
        `/api/certificates/view/${generatedCertificate.certificateId}`,
        {
          responseType: 'blob',
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      const pdfUrl = window.URL.createObjectURL(
        new Blob([response.data], { type: 'application/pdf' })
      );
      setViewingPdf(pdfUrl);
      setShowModal(true);
    } catch (err) {
      console.error('View certificate error:', err);
      toast.error('Failed to view certificate');
    }
  };

  if (loading) return <Loading />;

  if (completedCourses.length === 0)
    return (
      <div style={{ padding: '2rem 0' }}>
        <div className="container text-center">
          <div style={{ fontSize: '4rem', color: '#6c757d', marginBottom: '1rem' }}>
            <FaGraduationCap />
          </div>
          <h2>No Completed Courses</h2>
          <p className="text-muted mb-4">
            You need to complete at least one course before you can generate a certificate.
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/courses')}>
            Browse Courses
          </button>
        </div>
      </div>
    );

  return (
    <div style={{ padding: '2rem 0' }}>
      <div className="container">
        <div className="text-center mb-5">
          <div style={{ fontSize: '3rem', color: '#007bff', marginBottom: '1rem' }}>
            <FaCertificate />
          </div>
          <h1>Generate Certificate</h1>
          <p className="text-muted">Create a professional certificate for your completed course</p>
        </div>

        <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
          <form onSubmit={handleGenerateCertificate}>
            <div className="form-group mb-3">
              <label className="form-label">
                <FaUser style={{ marginRight: '8px' }} />
                Your Name (as it should appear on certificate)
              </label>
              <input
                type="text"
                className="form-control"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                required
                placeholder="Enter your full name"
              />
            </div>

            <div className="form-group mb-3">
              <label className="form-label">
                <FaGraduationCap style={{ marginRight: '8px' }} />
                Select Completed Course
              </label>
              <select
                className="form-control"
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                required
              >
                <option value="">Choose a course...</option>
                {completedCourses.map((completed) => (
                  <option key={completed.courseId._id} value={completed.courseId._id}>
                    {completed.courseId.title}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn btn-primary w-100" disabled={generating}>
              <FaDownload style={{ marginRight: '8px' }} />
              {generating ? 'Generating Certificate...' : 'Generate Certificate'}
            </button>
          </form>

          {generatedCertificate && (
            <div className="mt-3 text-center">
              <h5 className="mb-2">Certificate Ready!</h5>
              <button onClick={handleViewCertificate} className="btn btn-sm btn-info me-2">
                <FaEye style={{ marginRight: '5px' }} /> View
              </button>
              <button onClick={handleDownloadCertificate} className="btn btn-sm btn-success">
                <FaDownload style={{ marginRight: '5px' }} /> Download
              </button>
            </div>
          )}
        </div>

        {/* Completed Courses List */}
        <div className="mt-5">
          <h3 className="text-center mb-4">Your Completed Courses</h3>
          <div className="d-flex flex-wrap gap-4 justify-content-center">
            {completedCourses.map((completed) => (
              <div key={completed.courseId._id} className="card" style={{ width: '300px' }}>
                <img
                  src={completed.courseId.image}
                  alt={completed.courseId.title}
                  style={{
                    width: '100%',
                    height: '150px',
                    objectFit: 'cover',
                    borderTopLeftRadius: '12px',
                    borderTopRightRadius: '12px'
                  }}
                />
                <div style={{ padding: '1rem' }}>
                  <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                    {completed.courseId.title}
                  </h4>
                  <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    {completed.courseId.instructor}
                  </p>
                  <div className="d-flex align-items-center gap-2">
                    <FaGraduationCap style={{ color: '#28a745' }} />
                    <span style={{ color: '#28a745', fontSize: '0.9rem' }}>
                      Completed on {new Date(completed.completedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Floating PDF Modal */}
      {showModal && (
        <div
          className="modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 9999
          }}
          onClick={() => {
            setShowModal(false);
            setViewingPdf(null);
          }}
        >
          <div
            style={{
              width: '80%',
              height: '90%',
              background: '#fff',
              borderRadius: '8px',
              overflow: 'hidden',
              position: 'relative'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <iframe src={viewingPdf} title="Certificate" style={{ width: '100%', height: '100%' }} />
            <button
              onClick={() => {
                setShowModal(false);
                setViewingPdf(null);
              }}
              style={{
                position: 'absolute',
                top: 10,
                right: 10,
                padding: '5px 10px',
                background: 'red',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CertificateGenerator;
