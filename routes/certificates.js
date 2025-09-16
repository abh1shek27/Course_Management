const express = require('express');
const PDFDocument = require('pdfkit');
const Certificate = require('../models/Certificate');
const Course = require('../models/Course');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

// ===================== Generate Certificate =====================
router.post('/generate', auth, async (req, res) => {
  try {
    const { courseId } = req.body;
    if (!courseId) return res.status(400).json({ message: 'Course ID is required' });

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Ensure course is completed
    const hasCompleted = user.completedCourses.find(
      completed => completed.courseId.toString() === courseId
    );
    if (!hasCompleted) {
      return res.status(400).json({ message: 'Course must be completed before generating certificate' });
    }

    // Check if certificate already exists
    let certificate = await Certificate.findOne({ userId: req.user.id, courseId });

    if (!certificate) {
      certificate = new Certificate({
        userId: req.user.id,
        courseId,
        studentName: user.name,
        courseTitle: course.title,
        instructorName: course.instructor,
        completionDate: new Date()
      });

      // 🔹 Generate PDF as Buffer
      const pdfBuffer = await generateCertificatePDF(certificate, course);
      certificate.pdf = pdfBuffer;
      await certificate.save();
    }

    res.json({
      message: 'Certificate ready',
      certificateId: certificate.certificateId,
      downloadUrl: `/api/certificates/download/${certificate.certificateId}`,
      viewUrl: `/api/certificates/view/${certificate.certificateId}`
    });

  } catch (error) {
    console.error('Certificate Generation Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ===================== Get User Certificates =====================
router.get('/user', auth, async (req, res) => {
  try {
    const certificates = await Certificate.find({ userId: req.user.id })
      .select('-pdf') // don’t send PDF in list
      .populate('courseId', 'title instructor')
      .sort({ completionDate: -1 });

    res.json(certificates);
  } catch (error) {
    console.error('Error fetching certificates:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ===================== Download Certificate =====================
router.get('/download/:certificateId', auth, async (req, res) => {
  try {
    const { certificateId } = req.params;

    // ✅ Detect if it's a Mongo ObjectId (24 hex chars) or UUID
    let query;
    if (/^[0-9a-fA-F]{24}$/.test(certificateId)) {
      query = { _id: certificateId, userId: req.user.id };
    } else {
      query = { certificateId, userId: req.user.id };
    }

    const certificate = await Certificate.findOne(query);

    if (!certificate || !certificate.pdf) {
      return res.status(404).json({ message: 'Certificate not found' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=certificate-${certificate.certificateId}.pdf`
    );
    res.send(certificate.pdf);

  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});


// ===================== View Certificate =====================
router.get('/view/:certificateId', auth, async (req, res) => {
  try {
    const { certificateId } = req.params;

    // Only use UUID, do not cast to ObjectId
    const certificate = await Certificate.findOne({ certificateId, userId: req.user.id });

    if (!certificate || !certificate.pdf) {
      return res.status(404).json({ message: 'Certificate not found' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.send(certificate.pdf);
  } catch (error) {
    console.error('View error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ===================== Generate PDF as Buffer =====================
async function generateCertificatePDF(certificate, course) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', layout: 'landscape' });
      const chunks = [];

      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // Simple Certificate Design
      doc.rect(0, 0, doc.page.width, doc.page.height).fill('#f8f9fa');
      doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40).lineWidth(3).stroke('#007bff');

      doc.fontSize(48).font('Helvetica-Bold').fill('#007bff')
        .text('Certificate of Completion', 0, 120, { align: 'center' });

      doc.fontSize(24).fill('#6c757d')
        .text('This is to certify that', 0, 200, { align: 'center' });

      doc.fontSize(36).fill('#212529')
        .text(certificate.studentName, 0, 250, { align: 'center' });

      doc.fontSize(18).fill('#6c757d')
        .text('has successfully completed the course', 0, 320, { align: 'center' });

      doc.fontSize(28).fill('#007bff')
        .text(course.title, 0, 360, { align: 'center' });

      doc.fontSize(16).fill('#6c757d')
        .text(`Instructor: ${course.instructor}`, 0, 420, { align: 'center' });

      doc.fontSize(16)
        .text(`Completed on: ${new Date(certificate.completionDate).toLocaleDateString()}`, 0, 450, { align: 'center' });

      // 🔹 Use certificateId (UUID), not Mongo _id
      doc.fontSize(12).fill('#adb5bd')
        .text(`Certificate ID: ${certificate.certificateId}`, 0, 500, { align: 'center' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

module.exports = router;
