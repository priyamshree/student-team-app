const express = require("express");
const router = express.Router();
const Member = require("../models/Member");
const multer = require("multer");
const fs = require("fs");

// =======================
// MULTER CONFIG
// =======================
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});

const upload = multer({ storage });

// =======================
// CREATE MEMBER
// =======================
router.post("/", upload.single("image"), async (req, res) => {
  try {
    const { name, role, email } = req.body;

    // Validation
    if (!name || !role || !email || !req.file) {
      return res.status(400).json({
        success: false,
        message: "All fields including image are required"
      });
    }

    // Duplicate check
    const existing = await Member.findOne({ email });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Member already exists"
      });
    }

    const member = new Member({
      name,
      role,
      email,
      image: req.file.filename
    });

    await member.save();

    res.status(201).json({
      success: true,
      message: "Member created successfully",
      data: member
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// =======================
// GET ALL MEMBERS + SEARCH
// =======================
router.get("/", async (req, res) => {
  try {
    const { search } = req.query;

    let query = {};

    if (search) {
      query = {
        name: { $regex: search, $options: "i" }
      };
    }

    const members = await Member.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: members.length,
      data: members
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// =======================
// GET SINGLE MEMBER
// =======================
router.get("/:id", async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Member not found"
      });
    }

    res.json({
      success: true,
      data: member
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// =======================
// UPDATE MEMBER
// =======================
router.put("/:id", upload.single("image"), async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Member not found"
      });
    }

    // Update fields
    member.name = req.body.name || member.name;
    member.role = req.body.role || member.role;
    member.email = req.body.email || member.email;

    // Replace image if new uploaded
    if (req.file) {
      if (member.image) {
        try {
          fs.unlinkSync(`uploads/${member.image}`);
        } catch (err) {
          console.log("Old image not found");
        }
      }
      member.image = req.file.filename;
    }

    await member.save();

    res.json({
      success: true,
      message: "Member updated successfully",
      data: member
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// =======================
// DELETE MEMBER
// =======================
router.delete("/:id", async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Member not found"
      });
    }

    // Delete image file
    if (member.image) {
      try {
        fs.unlinkSync(`uploads/${member.image}`);
      } catch (err) {
        console.log("Image already deleted");
      }
    }

    await member.deleteOne();

    res.json({
      success: true,
      message: "Member deleted successfully"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

module.exports = router;