import "../config/env";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import Employee from "../models/Employee";
import Job from "../models/Job";
import User from "../models/Users";
import { connectDB } from "../config/db";
import { buildCvProfile, buildJobProfile } from "../services/profiles";

/** Fills an EMPTY local database with fictional demo data: npm run seed */
const PASSWORD = "demo12345";

const companies = [
    { name: "Nadia Karim", companyName: "Shapla Software", email: "employer@demo.test", about: "Shapla Software builds payment and logistics products used by retailers across Bangladesh. We are a team of 60 with a calm, remote-friendly culture." },
    { name: "Imran Hossain", companyName: "Meghna Finance", email: "meghna@demo.test", about: "Meghna Finance provides lending and savings products to small businesses." },
    { name: "Tania Rahman", companyName: "Kornophuli Apparel", email: "kornophuli@demo.test", about: "Kornophuli Apparel is a knitwear manufacturer exporting to Europe." },
    { name: "Rafi Ahmed", companyName: "Doyel Digital", email: "doyel@demo.test", about: "Doyel Digital is a creative agency helping local brands grow online." },
];

type Row = [company: number, title: string, category: string, location: string, place: string, type: string, salary: string, experience: string, vacancy: number, requirements: string, responsibilities: string];
const jobs: Row[] = [
    [0, "Full Stack Developer", "IT & Software", "Dhaka", "Hybrid", "full-time", "Tk. 70,000 - 110,000 (Monthly)", "2 to 4 years", 2,
        "At least 2 years of experience building web applications with Node.js\nStrong React and TypeScript skills\nExperience with MongoDB or another NoSQL database\nFamiliar with Docker and CI/CD pipelines\nBachelor's degree in Computer Science or a related field",
        "Build and maintain features across the React frontend and Node.js services\nDesign REST APIs with the mobile team\nReview code and write automated tests"],
    [0, "Machine Learning Engineer", "IT & Software", "Dhaka", "Remote", "full-time", "Tk. 100,000 - 160,000 (Monthly)", "3 to 5 years", 1,
        "Experience training and deploying machine learning models in Python\nHands-on work with PyTorch or TensorFlow\nKnowledge of NLP and vector embeddings\nAble to explain model results to non-technical colleagues",
        "Build recommendation and fraud detection models\nMonitor models in production\nWork with product teams to define success metrics"],
    [0, "UI/UX Designer", "Design & Creative", "Chattogram", "Office-based", "full-time", "Tk. 45,000 - 70,000 (Monthly)", "1 to 3 years", 1,
        "A portfolio of shipped web or mobile products\nAdvanced Figma skills, including components and prototyping\nExperience running usability tests with real users\nUnderstanding of HTML and CSS",
        "Design user flows, wireframes and final screens\nMaintain the design system\nInterview customers with the product manager"],
    [0, "Software Engineering Intern", "IT & Software", "Dhaka", "Office-based", "internship", "Tk. 15,000 (Monthly)", "No experience needed", 4,
        "Final-year student or recent graduate in Computer Science\nComfortable with JavaScript or Python\nBasic knowledge of Git\nEager to learn and ask questions",
        "Fix bugs with a mentor\nWrite tests and documentation\nPresent a small project at the end of the internship"],
    [1, "Accounts Executive", "Accounting & Finance", "Dhaka", "Office-based", "full-time", "Tk. 30,000 - 42,000 (Monthly)", "1 to 2 years", 2,
        "BBA or MBA in Accounting or Finance\nExperience preparing monthly financial statements\nGood knowledge of VAT and tax rules in Bangladesh\nSkilled in Excel and Tally",
        "Keep daily accounts and bank reconciliations\nPrepare VAT returns\nSupport the annual audit"],
    [1, "Customer Support Officer", "Customer Service", "Sylhet", "Office-based", "full-time", "Tk. 22,000 - 28,000 (Monthly)", "0 to 1 year", 6,
        "Excellent spoken Bangla and good English\nCustomer service experience is a plus\nPatient and able to stay calm with upset customers\nBasic computer skills",
        "Answer customer calls and messages\nRecord and follow up complaints\nExplain loan products clearly"],
    [1, "Data Analyst", "Data & Analytics", "Dhaka", "Hybrid", "contract", "Tk. 60,000 - 85,000 (Monthly)", "2 to 3 years", 1,
        "Strong SQL skills\nExperience building dashboards in Power BI or Tableau\nAble to clean and analyse data with Python\nComfortable presenting findings to managers",
        "Report on loan performance\nBuild dashboards for branch managers\nFind patterns in repayment data"],
    [2, "Senior Merchandiser", "Garments & Textile", "Gazipur", "Office-based", "full-time", "Tk. 60,000 - 90,000 (Monthly)", "5 to 8 years", 2,
        "At least 5 years of merchandising experience in knitwear\nExperience working with European buyers\nGood knowledge of costing, sampling and production planning\nStrong negotiation skills",
        "Manage orders from sampling to shipment\nNegotiate prices with buyers and suppliers\nFollow up production schedules"],
    [2, "HR Officer", "HR & Administration", "Gazipur", "Office-based", "full-time", "Tk. 32,000 - 45,000 (Monthly)", "2 to 3 years", 1,
        "Experience with recruitment and onboarding\nKnowledge of Bangladesh labour law\nExperience running payroll\nGood communication skills",
        "Run hiring for factory and office roles\nPrepare monthly payroll\nKeep employee records"],
    [3, "Digital Marketing Executive", "Marketing & Sales", "Dhaka", "Hybrid", "full-time", "Tk. 35,000 - 50,000 (Monthly)", "1 to 3 years", 2,
        "Experience running Facebook and Google ad campaigns\nKnowledge of SEO and Google Analytics\nStrong content writing in Bangla and English\nCreative ideas for social media",
        "Plan and run paid campaigns\nReport results to clients every week\nWork with designers on ad creatives"],
    [3, "Graphic Designer", "Design & Creative", "Dhaka", "Remote", "part-time", "Tk. 20,000 - 30,000 (Monthly)", "1 to 2 years", 1,
        "Advanced Photoshop and Illustrator skills\nPortfolio of social media and print work\nGood sense of typography and colour",
        "Design social media posts and banners\nPrepare print-ready files"],
];

const demoCv = `Arif Hasan
Full stack developer, Dhaka

Experience
Software Engineer, Example Commerce Ltd, 2022 to 2025
• Built REST APIs with Node.js, Express and MongoDB for an online shop serving 40,000 customers
• Developed responsive interfaces in React and TypeScript
• Mentored two junior developers and reviewed their code
Junior Developer, Sample Studio, 2021 to 2022
• Created landing pages with HTML, CSS and JavaScript
• Analysed sales data with Python and SQL

Education
B.Sc. in Computer Science and Engineering, 2021

Skills
JavaScript, TypeScript, React, Node.js, MongoDB, Python, SQL, Git, Figma`;

const run = async () => {
    if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed in production");
    await connectDB();
    if (mongoose.connection.readyState !== 1) throw new Error("MongoDB is not running");
    if ((await Job.countDocuments()) || (await User.countDocuments()) || (await Employee.countDocuments())) {
        throw new Error("The database already has data, so nothing was changed");
    }
    const password = await bcrypt.hash(PASSWORD, 10);
    const employers = await Employee.insertMany(companies.map(({ about, ...c }) => ({ ...c, password })));

    for (const [i, [company, title, category, location, jobLocation, employmentStatus, salary, experience, vacancy, requirements, responsibilities]] of jobs.entries()) {
        const posted = new Date(Date.now() - i * 20 * 60 * 60 * 1000);
        const job = new Job({
            employeeId: employers[company]._id, title, category, location, jobLocation, employmentStatus, salary, experience, vacancy,
            requirements, responsibilities, companyInfo: companies[company].about, age: "Any", gender: "any",
            deadline: new Date(new Date().setUTCHours(0, 0, 0, 0) + (20 + i) * 24 * 60 * 60 * 1000),
            published: posted.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
            createdAt: posted,
        });
        await job.save();
        await buildJobProfile(job);
    }

    const user = await User.create({
        firstName: "Arif", lastName: "Hasan", email: "candidate@demo.test", passwordHash: password,
        gender: "other", countryCode: "+880", phoneNumber: "1700000000",
    });
    await buildCvProfile(user._id, demoCv, "Arif-Hasan-CV.pdf");

    console.log(`Added ${jobs.length} demo jobs.`);
    console.log(`Candidate: candidate@demo.test / ${PASSWORD}`);
    console.log(`Employer:  employer@demo.test / ${PASSWORD}`);
};

run()
    .catch((err) => {
        console.error(err.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
