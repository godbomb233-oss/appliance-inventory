const express = require("express");
require("dotenv").config();
const db = require("./db");

console.log("DB file loaded");

const app = express();

// Shows success or error messages on a simple page
function showMessage(res, message) {
  res.send(`
    <html>
    <head>
      <style>
        body {
          text-align: center;
          margin: 0;
          padding-top: 220px;
          font-family: Arial;
          background-color: #eef3f7;
          color: #1f2933;
        }

        h1 {
          background-color: white;
          display: inline-block;
          padding: 30px 45px;
          border-radius: 10px;
          border: 1px solid #d0d7de;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
        }

        a {
          display: block;
          width: 200px;
          margin: 25px auto;
          padding: 12px;
          font-size: 20px;
          color: white;
          background-color: #2f6fed;
          text-decoration: none;
          border-radius: 6px;
        }

        a:hover {
          background-color: #255bc4;
        }

        footer {
          margin-top: 60px;
          color: #52616f;
          font-size: 14px;
        }
      </style>
    </head>
    <body>
      <h1>${message}</h1>
      <a href="/">Back Home</a>
      <footer>Berkay Yalmaz / 3128681</footer>
    </body>
    </html>
  `);
}

app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

app.get("/", (req, res) => {
  res.render("index");
});

app.get("/add", (req, res) => {
  res.render("add");
});

// Adds a user first, then links the appliance to that user
app.post("/add", (req, res) => {
  const {
    first_name,
    last_name,
    address,
    mobile,
    email,
    eircode,
    appliance_type,
    brand,
    model_number,
    serial_number,
    purchase_date,
    warranty_expiration_date,
    cost
  } = req.body;

  const userQuery = `
    INSERT INTO users
    (first_name, last_name, address, mobile, email, eircode)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  db.query(userQuery, [first_name, last_name, address, mobile, email, eircode], (err, userResult) => {
    if (err) throw err;

    const user_id = userResult.insertId;

    const applianceQuery = `
      INSERT INTO appliances
      (user_id, appliance_type, brand, model_number, serial_number, purchase_date, warranty_expiration_date, cost)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
      applianceQuery,
      [user_id, appliance_type, brand, model_number, serial_number, purchase_date, warranty_expiration_date, cost],
      (err) => {
        if (err) throw err;
        showMessage(res, "Appliance Added Successfully");
      }
    );
  });
});

app.get("/search", (req, res) => {
  res.render("search");
});

// Joins both tables so customer and appliance details are shown together
app.post("/search", (req, res) => {
  const serial_number = req.body.serial_number;

  const query = `
    SELECT users.*, appliances.*
    FROM appliances
    JOIN users ON appliances.user_id = users.user_id
    WHERE appliances.serial_number = ?
  `;

  db.query(query, [serial_number], (err, results) => {
    if (err) throw err;

    if (results.length === 0) {
      showMessage(res, "No matching appliance found");
    } else {
      res.render("search", { appliance: results[0] });
    }
  });
});

app.get("/update", (req, res) => {
  res.render("update");
});

app.post("/update", (req, res) => {
  const serial_number = req.body.serial_number;

  const query = `
    SELECT 
      users.user_id,
      users.first_name,
      users.last_name,
      users.address,
      users.mobile,
      users.email,
      users.eircode,
      appliances.appliance_type,
      appliances.brand,
      appliances.model_number,
      appliances.serial_number,
      appliances.purchase_date,
      appliances.warranty_expiration_date,
      appliances.cost
    FROM appliances
    JOIN users ON appliances.user_id = users.user_id
    WHERE appliances.serial_number = ?
  `;

  db.query(query, [serial_number], (err, results) => {
    if (err) throw err;

    if (results.length === 0) {
      showMessage(res, "No appliance found");
    } else {
      res.render("update", { appliance: results[0] });
    }
  });
});

// Updates both user and appliance tables
app.post("/update-save", (req, res) => {
  const {
    user_id,
    first_name,
    last_name,
    address,
    mobile,
    email,
    eircode,
    appliance_type,
    brand,
    model_number,
    serial_number,
    purchase_date,
    warranty_expiration_date,
    cost
  } = req.body;

  const userQuery = `
    UPDATE users
    SET first_name = ?, last_name = ?, address = ?, mobile = ?, email = ?, eircode = ?
    WHERE user_id = ?
  `;

  db.query(userQuery, [first_name, last_name, address, mobile, email, eircode, user_id], (err) => {
    if (err) throw err;

    const applianceQuery = `
      UPDATE appliances
      SET appliance_type = ?, brand = ?, model_number = ?, purchase_date = ?, warranty_expiration_date = ?, cost = ?
      WHERE serial_number = ?
    `;

    db.query(
      applianceQuery,
      [appliance_type, brand, model_number, purchase_date, warranty_expiration_date, cost, serial_number],
      (err) => {
        if (err) throw err;
        showMessage(res, "Appliance updated successfully");
      }
    );
  });
});

app.get("/delete", (req, res) => {
  res.render("delete");
});

app.post("/delete", (req, res) => {
  const serial_number = req.body.serial_number;

  const query = `
    SELECT users.first_name, users.last_name, appliances.*
    FROM appliances
    JOIN users ON appliances.user_id = users.user_id
    WHERE appliances.serial_number = ?
  `;

  db.query(query, [serial_number], (err, results) => {
    if (err) throw err;

    if (results.length === 0) {
      showMessage(res, "No appliance found");
    } else {
      res.render("delete", { appliance: results[0] });
    }
  });
});

app.post("/delete-confirm", (req, res) => {
  const serial_number = req.body.serial_number;

  const query = `
    DELETE FROM appliances
    WHERE serial_number = ?
  `;

  db.query(query, [serial_number], (err, result) => {
    if (err) throw err;

    if (result.affectedRows === 0) {
      showMessage(res, "No appliance found");
    } else {
      showMessage(res, "Appliance deleted successfully");
    }
  });
});

app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});
