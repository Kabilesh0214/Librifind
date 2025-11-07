import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import axios from "axios";

// Connect PGAdmin
const db = new pg.Client({
  user: "postgres",
  host: "localhost",
  password: "pandiselvi",
  database: "librifind",
  port: 5432
});
db.connect();

const app = express();
const port = 3000;

app.use(express.static("public"));
app.use(bodyParser.urlencoded({extended:true}));

// Home page
app.get("/", async (req, res) => {
  const response = await db.query("SELECT * FROM book_details");
  const result = response.rows;
  res.render("index.ejs", {bookDetails : result});
});

// Add book
app.get("/addbook", (req, res) => {
  res.render("add.ejs", {searchKeyword: "", searchBookDetails : [], error : ""});
});

// Search book
app.post("/search", async (req, res) => {
  const searchKeyword = req.body.searchKeyword;
  if (searchKeyword !== "") {
    const response = await axios.get(`https://openlibrary.org/search.json?title=${searchKeyword}`);
    const result = response.data.docs;
    const searchBooks = result.slice(0, 20);
    let searchBookDetails = [];
    try{
      for (let i = 0; i < 20; i++){
        let coverId = searchBooks[i].cover_i;
        let coverURL = `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`;
        let bookName = searchBooks[i].title;
        let authorName = searchBooks[i].author_name;
        let publishedYear = searchBooks[i].first_publish_year;
        let key = searchBooks[i].key.split("/").pop();
        let singleBook = {
          "key" : key,
          "book_cover" : coverURL,
          "book_name" : bookName,
          "author_name" : authorName,
          "published_year" : publishedYear
        }
        if (coverId) {
        searchBookDetails.push(singleBook);
        }
      }
      res.render("add.ejs", {searchKeyword: searchKeyword, searchBookDetails : searchBookDetails, error : ""});
    } catch {
        res.render("add.ejs", {searchKeyword: searchKeyword, searchBookDetails : "", error : "Book not found"});
    }
  } else {
    res.render("add.ejs", {searchKeyword: searchKeyword, searchBookDetails : "", error : "Search here ⬆️"});
  }
});

// Details
app.post("/detail", async (req, res) => {
  let cover = req.query.cover;
  cover = cover.replace("-M", "-L");
  const name = req.query.name;
  const authorName = req.query.authorname;
  const publishedYear = req.query.year;
  res.render("detail.ejs", {title : name, coverSource : cover, authorName : authorName, publishedYear : publishedYear});
});

// Cancel
app.get("/cancel", (req, res) => {
  res.redirect("/");
});

// Save details
app.post("/save", async (req, res) => {
  const cover = req.body.cover;
  const title = req.body.title;
  const authorName = req.body.authorName;
  const notes = req.body.notes;
  const rating = req.body.rating;
  const publishedYear = req.body.publishedYear;
  const dateAdded = new Date();
  const response = db.query("INSERT INTO book_details (book_name, published_year, author_name, cover, rating, date_added, notes) VALUES ($1, $2, $3, $4, $5, $6, $7)", [title, publishedYear, authorName, cover, rating, dateAdded, notes]);
  res.redirect("/");
});

// Get details 
app.get("/getdetails/:id", async (req, res) => {
  const id = req.params.id;
  const response = await db.query("SELECT * FROM book_details WHERE id = $1", [id]);
  const result = response.rows;
  const date = result[0].date_added;
  const dateAdded = String(date).slice(4,16);
  res.render("edit.ejs", {bookDetail : result[0], dateAdded : dateAdded});
});

app.listen(port, () => {
  console.log(`Listening to port ${port}`);
});