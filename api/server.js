const express = require("express");
const nodemailer = require("nodemailer");
const bodyParser = require("body-parser");
const multer = require("multer");
require("dotenv").config();

const app = express();

function generateRFQNumber() {
    const year = new Date().getFullYear();
    const randomNumber = Math.floor(10000 + Math.random() * 90000);
    return `NOM-${year}-${randomNumber}`;
}

const upload = multer({
    storage: multer.memoryStorage()
});

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json()); // Added to ensure JSON payloads from frontend work smoothly

app.post(
    "/api/server",
    upload.single("attachment"),
    async (req, res) => {
        const rfqNumber = generateRFQNumber();
        const {
            name,
            occupation,
            company,
            email,
            phone,
            deliveryDate,
            supplyType,
            timeline,
            request
        } = req.body;

        const transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD
            }
        });

        try {
            // Email sent to Nomarkan
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: [
                    "procurement@nomarkan.com",
                    "sales@nomarkan.com",
                    "manager@nomarkan.com"
                ],
                subject: `New Procurement Request ${rfqNumber} - ${company}`,
                attachments: req.file ? [{
                    filename: req.file.originalname,
                    content: req.file.buffer
                }] : [],
                text: `
NEW PROCUREMENT REQUEST

REFERENCE NUMBER:
${rfqNumber}

Customer:
${name}

Occupation:
${occupation}

Company:
${company}

Email:
${email}

Phone:
${phone}

Supply Category:
${supplyType}

Required Delivery Date:
${deliveryDate}

Timeline:
${timeline}

Request:
${request}
`
            });

            // Confirmation email back to customer
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: `Nomarkan Enterprises - Request Received ${rfqNumber}`,
                text: `
Dear ${name},

Thank you for contacting Nomarkan Enterprises.

Your procurement request has been successfully received.

Your reference number is:
${rfqNumber}

Please keep this reference number for future communication.

Our team will review your requirements and respond shortly.

Regards,
Nomarkan Enterprises
`
            });

            // Return the styled success page
            res.send(`
            <!DOCTYPE html>
            <html>
            <head>
            <title>Inquiry Received</title>
            <style>
            body {
            font-family:Arial;
            background:#f5f7fa;
            display:flex;
            height:100vh;
            align-items:center;
            justify-content:center;
            }
            .card {
            background:white;
            padding:50px;
            border-radius:25px;
            text-align:center;
            box-shadow:0 20px 50px rgba(0,0,0,.1);
            }
            .reference {
            font-size:32px;
            font-weight:bold;
            color:#12b5df;
            margin:25px 0;
            }
            </style>
            </head>
            <body>
            <div class="card">
            <h1>Thank you for your inquiry</h1>
            <p>Nomarkan Enterprises has received your procurement request.</p>
            <p>Your reference number is:</p>
            <div class="reference">${rfqNumber}</div>
            <p>Please save this number for future communication.</p>
            </div>
            </body>
            </html>
            `);

        } catch (error) {
            console.error("Email Error:", error);
            res.status(500).send("Error processing your request. Please try again later.");
        }
    }
);

module.exports = app;