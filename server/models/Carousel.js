const mongoose = require('mongoose');

// Only one application field, as required.
const carouselSchema = new mongoose.Schema({
  image: { type: String, required: true },
});

module.exports = mongoose.model('Carousel', carouselSchema);
