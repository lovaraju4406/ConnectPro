const express = require('express');
const router = express.Router();
const Job = require('../models/Job');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Get all jobs with filters and pagination
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      location,
      employmentType,
      locationType,
      status = 'active'
    } = req.query;

    const query = { status };

    // Search in title, company, description, skills
    if (search) {
      query.$text = { $search: search };
    }

    if (location) {
      query.location = new RegExp(location, 'i');
    }

    if (employmentType) {
      query.employmentType = employmentType;
    }

    if (locationType) {
      query.locationType = locationType;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const jobs = await Job.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Populate poster information
    const jobsWithPosters = await Promise.all(
      jobs.map(async (job) => {
        const poster = await User.findOne({ firebaseUid: job.postedBy })
          .select('name email profilePicture')
          .lean();
        return { ...job, poster };
      })
    );

    const total = await Job.countDocuments(query);

    res.json({
      jobs: jobsWithPosters,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      totalJobs: total
    });
  } catch (error) {
    console.error('Error fetching jobs:', error);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

// Get a specific job by ID
router.get('/:jobId', async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId).lean();

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Increment views
    await Job.findByIdAndUpdate(req.params.jobId, { $inc: { views: 1 } });

    // Get poster information
    const poster = await User.findOne({ firebaseUid: job.postedBy })
      .select('name email profilePicture bio')
      .lean();

    res.json({ ...job, poster });
  } catch (error) {
    console.error('Error fetching job:', error);
    res.status(500).json({ error: 'Failed to fetch job' });
  }
});

// Create a new job
router.post('/', async (req, res) => {
  try {
    const jobData = req.body;

    if (!jobData.postedBy) {
      return res.status(400).json({ error: 'Poster ID is required' });
    }

    // Verify user exists
    const user = await User.findOne({ firebaseUid: jobData.postedBy });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const job = new Job(jobData);
    await job.save();

    res.status(201).json(job);
  } catch (error) {
    console.error('Error creating job:', error);
    res.status(500).json({ error: 'Failed to create job' });
  }
});

// Update a job
router.put('/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const updateData = req.body;
    const { userId } = req.query; // User trying to update

    const job = await Job.findById(jobId);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Check if user is the poster
    if (job.postedBy !== userId) {
      return res.status(403).json({ error: 'Unauthorized to update this job' });
    }

    // Don't allow updating certain fields
    delete updateData.postedBy;
    delete updateData.applicants;

    const updatedJob = await Job.findByIdAndUpdate(
      jobId,
      updateData,
      { new: true, runValidators: true }
    );

    res.json(updatedJob);
  } catch (error) {
    console.error('Error updating job:', error);
    res.status(500).json({ error: 'Failed to update job' });
  }
});

// Delete a job
router.delete('/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const { userId } = req.query;

    const job = await Job.findById(jobId);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    if (job.postedBy !== userId) {
      return res.status(403).json({ error: 'Unauthorized to delete this job' });
    }

    await Job.findByIdAndDelete(jobId);

    res.json({ message: 'Job deleted successfully' });
  } catch (error) {
    console.error('Error deleting job:', error);
    res.status(500).json({ error: 'Failed to delete job' });
  }
});

// Apply to a job
router.post('/:jobId/apply', async (req, res) => {
  try {
    const { jobId } = req.params;
    const { userId, resume, coverLetter } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const job = await Job.findById(jobId);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Check if already applied
    const hasApplied = job.applicants.some(app => app.userId === userId);
    if (hasApplied) {
      return res.status(400).json({ error: 'Already applied to this job' });
    }

    // Add applicant
    job.applicants.push({
      userId,
      resume,
      coverLetter,
      appliedAt: new Date(),
      status: 'applied'
    });

    await job.save();

    // Create notification for job poster
    const applicant = await User.findOne({ firebaseUid: userId });
    const notification = new Notification({
      userId: job.postedBy,
      type: 'job_application',
      title: 'New Job Application',
      message: `${applicant.name} applied for ${job.title}`,
      actorId: userId,
      actorName: applicant.name,
      actorAvatar: applicant.profilePicture,
      relatedId: jobId,
      relatedType: 'job',
      actionUrl: `/jobs/${jobId}`
    });
    await notification.save();

    res.json({ message: 'Application submitted successfully', job });
  } catch (error) {
    console.error('Error applying to job:', error);
    res.status(500).json({ error: 'Failed to apply to job' });
  }
});

// Get user's applications
router.get('/user/:userId/applications', async (req, res) => {
  try {
    const { userId } = req.params;

    const jobs = await Job.find({
      'applicants.userId': userId
    }).sort({ 'applicants.appliedAt': -1 }).lean();

    const applications = jobs.map(job => {
      const application = job.applicants.find(app => app.userId === userId);
      return {
        jobId: job._id,
        title: job.title,
        company: job.company,
        location: job.location,
        ...application
      };
    });

    res.json(applications);
  } catch (error) {
    console.error('Error fetching applications:', error);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// Get jobs posted by user
router.get('/user/:userId/posted', async (req, res) => {
  try {
    const { userId } = req.params;

    const jobs = await Job.find({ postedBy: userId })
      .sort({ createdAt: -1 })
      .lean();

    res.json(jobs);
  } catch (error) {
    console.error('Error fetching posted jobs:', error);
    res.status(500).json({ error: 'Failed to fetch posted jobs' });
  }
});

// Update application status (for job poster)
router.put('/:jobId/applications/:applicantId', async (req, res) => {
  try {
    const { jobId, applicantId } = req.params;
    const { status, userId } = req.body; // userId is the job poster

    const job = await Job.findById(jobId);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    if (job.postedBy !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const applicant = job.applicants.id(applicantId);
    if (!applicant) {
      return res.status(404).json({ error: 'Applicant not found' });
    }

    applicant.status = status;
    await job.save();

    // Notify applicant of status change
    const notification = new Notification({
      userId: applicant.userId,
      type: 'job_status_update',
      title: 'Application Status Updated',
      message: `Your application for ${job.title} has been ${status}`,
      actorId: userId,
      relatedId: jobId,
      relatedType: 'job',
      actionUrl: `/jobs/${jobId}`
    });
    await notification.save();

    res.json({ message: 'Application status updated', job });
  } catch (error) {
    console.error('Error updating application status:', error);
    res.status(500).json({ error: 'Failed to update application status' });
  }
});

module.exports = router;
