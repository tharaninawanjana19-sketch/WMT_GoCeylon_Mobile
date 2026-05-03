const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

const {
  getSavedLocations, saveLocation, removeSavedLocation,
  getItineraries, createItinerary, updateItinerary, deleteItinerary,
  getPreferences, updatePreferences, getRecommendations,
  getNotifications, markAsRead, markAllAsRead,
} = require('../controllers/discoveryController');

router.use(protect);

// Saved Locations
router.get('/saved', getSavedLocations);
router.post('/saved', saveLocation);
router.delete('/saved/:id', removeSavedLocation);

// Itineraries
router.get('/itineraries', getItineraries);
router.post('/itineraries', createItinerary);
router.put('/itineraries/:id', updateItinerary);
router.delete('/itineraries/:id', deleteItinerary);

// Preferences
router.get('/preferences', getPreferences);
router.put('/preferences', updatePreferences);

// Recommendations
router.get('/recommendations', getRecommendations);

// Notifications
router.get('/notifications', getNotifications);
router.put('/notifications/read-all', markAllAsRead);
router.put('/notifications/:id/read', markAsRead);

module.exports = router;
