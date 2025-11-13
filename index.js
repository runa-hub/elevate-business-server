const express = require("express");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const cors = require("cors");

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const uri =
  "mongodb+srv://elevate-Business:tQbCZpJiLtbORPMV@books.rmxx62m.mongodb.net/?appName=Books";

// MongoDB client
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    await client.connect();
    console.log("Connected to MongoDB!");

    const db = client.db("movie-db");
    const movieCollection = db.collection("movie");
    const userCollection = db.collection("users");
    const watchCollection = db.collection("watchList");
    // users apis //
    app.post("/users", async (req, res) => {
      const newUsers = req.body;
      const image = req.body.image;
      const email = req.body.email;
      const query = { email: email };
      const existingUser = await userCollection.findOne(query);
      if (existingUser) {
        return res.status(409).send({ message: "User already exists" });
      } else {
        const result = await userCollection.insertOne({
          newUsers,
          email,
          image,
          createdAt: new Date(),
        });
        res.send(result);
      }
    });

    // Get all movies
    app.get("/movie", async (req, res) => {
      const movies = await movieCollection.find().toArray();
      res.send(movies);
    });

    //scearch Apis //
    app.get("/scearch", async (req, res) => {
      const scearchText = req.query.scearch;
      const result = await movieCollection
        .find({ title: { $regex: scearchText, $options: "i" } })
        .toArray();
      res.send(result);
    });

    // Add a new movie
    app.post("/movie", async (req, res) => {
      const newMovie = req.body;
      const result = await movieCollection.insertOne(newMovie);
      res.send(result);
    });

    // Get movie by ID
    app.get("/movie/:id", async (req, res) => {
      try {
        const id = req.params.id;
        console.log(id);
        const result = await movieCollection.findOne({ _id: new ObjectId(id) });

        if (!result) {
          return res.status(404).send({ message: "Movie not found" });
        }

        res.send(result);
      } catch (err) {
        console.error(err);
        res.status(500).send({ message: "Server error" });
      }
    });
    app.put("/movie/:id", async (req, res) => {
      const { id } = req.params;
      const movie = req.body;
      console.log(movie);
      console.log(id);
      // const ObjectId = new ObjectId(id);
      const filter = { _id: new ObjectId(id) };
      const updateDoc = { $set: movie };
      const result = await movieCollection.updateOne(filter, updateDoc);
      res.send({ success: true, result });
    });

    // Top 5 highest rated movies
    app.get("/top-rated", async (req, res) => {
      try {
        const result = await movieCollection
          .find()
          .sort({ rating: -1 })
          .limit(5)
          .toArray();

        res.send(result);
      } catch (error) {
        console.log(error);
        res.status(500).send({ message: "Server Error" });
      }
    });
    app.get("/recently-added", async (req, res) => {
      try {
        const result = await movieCollection
          .find()
          .sort({ addedAt: -1 })
          .limit(6)
          .toArray();

        res.send(result);
      } catch (error) {
        console.error(error);
        res.status(500).send({ message: "Server Error" });
      }
    });
    app.get("/movies/filter", async (req, res) => {
      try {
        const { genres, minRating, maxRating } = req.query;
        const query = {};

        if (genres) {
          const genreArray = genres.split(",").map((g) => g.trim());
          query.$or = [
            { genre: { $in: genreArray } },
            { genres: { $in: genreArray } },
          ];
        }

        const min = parseFloat(minRating);
        const max = parseFloat(maxRating);
        if (!isNaN(min) || !isNaN(max)) {
          query.rating = {};
          if (!isNaN(min)) query.rating.$gte = min;
          if (!isNaN(max)) query.rating.$lte = max;
        }

        console.log("MongoDB filter query =>", query);

        const result = await movieCollection.find(query).toArray();
        console.log("Mongo Result =>", result.length);

        res.send(result);
      } catch (err) {
        console.error(err);
        res.status(500).send({ message: "Server Error" });
      }
    });
    // app.get("/movies/filter", async (req, res) => {

    //   try {
    //     const genres = req.query.genres; // match React
    //     const minRating = req.query.minRating;
    //     const maxRating = req.query.maxRating;

    //     const query = {};

    //     if (genres) {
    //       const genreArray = genres.split(","); // split comma-separated string
    //       query.genres = { $in: genreArray }; // use $in for arrays
    //     }

    //     if (minRating != null || maxRating != null) {
    //       query.rating = {};
    //       if (minRating != null) query.rating.$gte = parseFloat(minRating);
    //       if (maxRating != null) query.rating.$lte = parseFloat(maxRating);
    //     }

    //     console.log("MongoDB query:", query);

    //     const result = await movieCollection.find(query).toArray();

    //     res.send(result);
    //   } catch (err) {
    //     console.error(err);
    //     res.status(500).send({ message: "Server Error" });
    //   }
    // });

    // app.get("/movies/filter", async (req, res) => {
    //   // const query = req.query;
    //   // console.log(query)
    //   try {
    //     const genre = req.query.genre;
    //     const minRating = req.query.minRating;
    //     const maxRating = req.query.maxRating;
    //     console.log(genre, minRating, maxRating);

    //     const query = {};

    //     if (genre) {
    //       const genreArray = genre.split(",");
    //       query.genre = { $in: genreArray };
    //     }

    //     if (minRating && maxRating) {
    //       query.rating = {
    //         $gte: parseFloat(minRating),
    //         $lte: parseFloat(maxRating),
    //       };
    //     }
    //     console.log(query);

    //     const result = await movieCollection.find(query).toArray();

    //     res.send(result);
    //   } catch (err) {
    //     console.error(err);
    //     res.status(500).send({ message: "Server Error" });
    //   }
    // });

    // Delete movie by ID
    app.delete("/movie/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const result = await movieCollection.deleteOne({
          _id: new ObjectId(id),
        });
        if (result.deletedCount === 0) {
          return res.status(404).send({ message: "Movie not found" });
        }
        res.send({ message: "Movie deleted successfully" });
      } catch (err) {
        console.error(err);
        res.status(500).send({ message: "Server error" });
      }
    });

    // post watchLish Apis //
    app.post("/watchlist", async (req, res) => {
      const watchList = req.body;
      console.log("my email", watchList);
      const result = await watchCollection.insertOne(watchList);
      res.send(result);
    });

    // Get user's watchlist movies
    app.get("/watchlist", async (req, res) => {
      const addedBy = req.query.addedBy;
      const query = {};

      if (addedBy) {
        query.addedBy = addedBy;
      }
      const cursor = watchCollection.find();
      const result = await cursor.toArray();
      res.send(result);
    });
    app.get("/watchlist/:id", async (req, res) => {
      id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await watchCollection.findOne(query);
      res.send(result);
    });

    app.delete("/watchlist/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: id };
      const result = await watchCollection.deleteOne(query);
      res.send(result);
    });

    // Ping test
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment successfully!");
  } finally {
  }
}

run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Server is running on port 3000");
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
