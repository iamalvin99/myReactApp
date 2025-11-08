import React, { useState, useEffect, useContext } from "react";
import { useSpinner } from "../Hooks/Spinner/UseSpinner";
import GenericButton from "../Generic/GenericButton/GenericButton";
import { AuthContext } from "../../context";
import { fetchData, mostMatchingString } from "../../searchUtils";

const FormReview = ({ hotel_name, check_in_date, userid, token }) => {
  const [reviewData, setReviewData] = useState(null);
  const { Spinner, startLoading, stopLoading } = useSpinner();

  const { om_userid, om_token } = useContext(AuthContext);
  const [hotelInfo, setHotelInfo] = useState(null);
  const [mapImage, setMapImage] = useState(null);

  const newHost = `https://www.onemap.gov.sg`;
  const baseUrl = `${newHost}/api/common/elastic/search`;

  const [formData, setFormData] = useState({
    rating: "",
    title: "",
    comment: "",
    image_url: "",
    suggested_theme: "",
  });
  const [submitError, setSubmitError] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);

  function fetchReviewFromBooking() {
    try {
      startLoading();
      const server_address = window.location.hostname;
      const encodedCredentials = btoa(`${userid}:${token}`);
      const date = new Date(check_in_date);
      const year = date.getUTCFullYear();
      const month = String(date.getUTCMonth() + 1).padStart(2, "0");
      const day = String(date.getUTCDate()).padStart(2, "0");
      const formattedCheckInDate = `${year}-${month}-${day}`;

      const headers = {
        Authorization: `Basic ${encodedCredentials}`,
        "Content-Type": "application/json",
      };
      const url = `http://${server_address}:5000`;
      fetch(`${url}/api/review/getReviewByBooking`, {
        method: "POST",
        headers: headers,
        body: JSON.stringify({
          user_email: userid,
          hotel_name: hotel_name,
          check_in_date: formattedCheckInDate,
        }),
      })
        .then((response) => {
          if (response.status === 200) {
            return response.json();
          } else if (response.status === 404) {
            setReviewData(null);
            return null;
          } else {
            return response.json().then((data) => {
              console.log("error data: ", data);
              throw new Error(data.message);
            });
          }
        })
        .then((data) => {
          if (data) {
            console.log(data);
            setReviewData(data);
          }
        })
        .catch((error) => {
          console.error(error);
          setReviewData(null);
        })
        .finally(() => {
          stopLoading();
        });
    } catch (error) {
      stopLoading();
    }
  }

  const fetchHotelInfoFromOneMap = async () => {
    if (!hotel_name || !om_token) return;

    try {
      startLoading();
      const queryResults = await fetchData(baseUrl, hotel_name);

      if (queryResults.length === 0) {
        setHotelInfo(null);
        return;
      }

      const queryResultNames = queryResults.map(
        (result) => result["SEARCHVAL"]
      );
      const [mostMatch, index] = mostMatchingString(
        hotel_name,
        queryResultNames
      );

      const result = queryResults[index];
      const hotelData = {
        name: mostMatch,
        address: result["ADDRESS"] || "Address not available",
        latitude: result["LATITUDE"],
        longitude: result["LONGITUDE"],
        postalCode: result["POSTAL"] || "N/A",
        searchVal: result["SEARCHVAL"],
      };

      setHotelInfo(hotelData);

      if (hotelData.latitude && hotelData.longitude && om_userid) {
        fetchStaticMap(hotelData.latitude, hotelData.longitude);
      }
    } catch (error) {
      console.error("Error fetching hotel info from OneMap:", error);
      setHotelInfo(null);
    } finally {
      stopLoading();
    }
  };

  const fetchStaticMap = async (lat, long) => {
    if (!om_token || !om_userid) return;

    try {
      const encodedCredentials = btoa(`${om_userid}:${om_token}`);
      const headers = {
        Authorization: `Basic ${encodedCredentials}`,
      };

      const url = "https://www.onemap.gov.sg/api/staticmap/getStaticImage?";
      const query_string = `layerchosen=default&latitude=${lat}&longitude=${long}&points=[${lat},${long}]&postal=&zoom=17&width=400&height=300&fillColor=0,255,0`;

      const response = await fetch(`${url}${query_string}`, {
        method: "GET",
        headers: headers,
      });

      if (response.ok) {
        const blob = await response.blob();
        const imageUrl = URL.createObjectURL(blob);
        setMapImage(imageUrl);
      }
    } catch (error) {
      console.error("Error fetching static map:", error);
    }
  };

  useEffect(() => {
    if (userid && token && hotel_name && check_in_date) {
      fetchReviewFromBooking();
    }
  }, [userid, token, hotel_name, check_in_date]);

  useEffect(() => {
    if (hotel_name && om_token) {
      console.log("fetching hotel info from onemap");
      fetchHotelInfoFromOneMap();
    }
  }, [hotel_name, om_token]);

  useEffect(() => {
    return () => {
      if (mapImage) {
        URL.revokeObjectURL(mapImage);
      }
    };
  }, [mapImage]);

  useEffect(() => {
    if (reviewData) {
      console.log(reviewData);
    }
  }, [reviewData]);

  const handleEditReview = () => {
    if (!reviewData || !reviewData.data) return;
    
    setFormData({
      rating: reviewData.data.rating?.toString() || "",
      title: reviewData.data.title || "",
      comment: reviewData.data.comment || "",
      image_url: reviewData.data.image_url || "",
      suggested_theme: reviewData.data.suggested_theme || "",
    });
    setIsEditMode(true);
    setSubmitError(null);
  };

  const handleUpdateReview = (e) => {
    e.preventDefault();
    setSubmitError(null);

    // Validate form data
    if (!formData.rating || !formData.title || !formData.comment) {
      setSubmitError(
        "Please fill in all required fields (Rating, Title, and Comment)."
      );
      return;
    }

    const ratingNum = parseInt(formData.rating);
    if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
      setSubmitError("Rating must be between 1 and 5.");
      return;
    }

    try {
      startLoading();
      const server_address = window.location.hostname;
      const encodedCredentials = btoa(`${userid}:${token}`);
      const formattedCheckInDate = formatCheckInDate(check_in_date);

      const headers = {
        Authorization: `Basic ${encodedCredentials}`,
        "Content-Type": "application/json",
      };
      const url = `http://${server_address}:5000`;

      const requestBody = {
        hotel_name: hotel_name,
        check_in_date: formattedCheckInDate,
      };

      if (formData.rating) {
        requestBody.rating = parseInt(formData.rating);
      }
      if (formData.title) {
        requestBody.title = formData.title;
      }
      if (formData.comment) {
        requestBody.comment = formData.comment;
      }
      if (formData.image_url) {
        requestBody.image_url = formData.image_url;
      }
      if (formData.suggested_theme) {
        requestBody.suggested_theme = formData.suggested_theme;
      }

      fetch(`${url}/api/review/updateReview`, {
        method: "POST",
        headers: headers,
        body: JSON.stringify(requestBody),
      })
        .then((response) => {
          if (response.status === 200) {
            return response.json();
          } else {
            return response.json().then((data) => {
              throw new Error(data.message || "Failed to update review");
            });
          }
        })
        .then((data) => {
          console.log("Review updated successfully:", data);
          setIsEditMode(false);
          setFormData({
            rating: "",
            title: "",
            comment: "",
            image_url: "",
            suggested_theme: "",
          });
          setTimeout(() => {
            fetchReviewFromBooking();
          }, 500);
        })
        .catch((error) => {
          console.error("Error updating review:", error);
          setSubmitError(
            error.message || "Failed to update review. Please try again."
          );
        })
        .finally(() => {
          stopLoading();
        });
    } catch (error) {
      stopLoading();
      setSubmitError("An unexpected error occurred. Please try again.");
    }
  };

  const handleDeleteReview = () => {
    try {
      startLoading();
      const server_address = window.location.hostname;
      const encodedCredentials = btoa(`${userid}:${token}`);
      const formattedCheckInDate = formatCheckInDate(check_in_date);

      const headers = {
        Authorization: `Basic ${encodedCredentials}`,
        "Content-Type": "application/json",
      };
      const url = `http://${server_address}:5000`;
      fetch(`${url}/api/review/deleteReview`, {
        method: "POST",
        headers: headers,
        body: JSON.stringify({
          hotel_name: hotel_name,
          check_in_date: formattedCheckInDate,
        }),
      })
        .then((response) => {
          if (response.status === 200) {
            return response.json();
          } else {
            return response.json().then((data) => {
              throw new Error(data.message || "Failed to delete review");
            });
          }
        })
        .then((data) => {
          console.log("Review deleted successfully:", data);
          setFormData({
            rating: "",
            title: "",
            comment: "",
            image_url: "",
            suggested_theme: "",
          });
          setIsEditMode(false);
          setTimeout(() => {
            fetchReviewFromBooking();
          }, 500);
        })
        .catch((error) => {
          console.error("Error deleting review:", error);
          setSubmitError(
            error.message || "Failed to delete review. Please try again."
          );
        })
        .finally(() => {
          stopLoading();
        });
    } catch (error) {
      stopLoading();
      setSubmitError("An unexpected error occurred. Please try again.");
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (submitError) setSubmitError(null);
  };

  const formatCheckInDate = (dateString) => {
    const date = new Date(dateString);
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const day = String(date.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitError(null);

    // Validate form data
    if (!formData.rating || !formData.title || !formData.comment) {
      setSubmitError(
        "Please fill in all required fields (Rating, Title, and Comment)."
      );
      return;
    }

    const ratingNum = parseInt(formData.rating);
    if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
      setSubmitError("Rating must be between 1 and 5.");
      return;
    }

    try {
      startLoading();
      const server_address = window.location.hostname;
      const encodedCredentials = btoa(`${userid}:${token}`);
      const formattedCheckInDate = formatCheckInDate(check_in_date);

      const headers = {
        Authorization: `Basic ${encodedCredentials}`,
        "Content-Type": "application/json",
      };
      const url = `http://${server_address}:5000`;

      const requestBody = {
        hotel_name: hotel_name,
        rating: parseInt(formData.rating),
        title: formData.title,
        comment: formData.comment,
        check_in_date: formattedCheckInDate,
      };

      if (formData.image_url) {
        requestBody.image_url = formData.image_url;
      }
      if (formData.suggested_theme) {
        requestBody.suggested_theme = formData.suggested_theme;
      }

      fetch(`${url}/api/review/createReview`, {
        method: "POST",
        headers: headers,
        body: JSON.stringify(requestBody),
      })
        .then((response) => {
          if (response.status === 201 || response.status === 200) {
            return response.json();
          } else {
            return response.json().then((data) => {
              throw new Error(data.message || "Failed to create review");
            });
          }
        })
        .then((data) => {
          console.log("Review created successfully:", data);
          setFormData({
            rating: "",
            title: "",
            comment: "",
            image_url: "",
            suggested_theme: "",
          });
          setTimeout(() => {
            fetchReviewFromBooking();
          }, 500);
        })
        .catch((error) => {
          console.error("Error creating review:", error);
          setSubmitError(
            error.message || "Failed to create review. Please try again."
          );
        })
        .finally(() => {
          stopLoading();
        });
    } catch (error) {
      stopLoading();
      setSubmitError("An unexpected error occurred. Please try again.");
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderStars = (rating) => {
    if (!rating) return null;
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span
          key={i}
          style={{
            color: i <= rating ? "#FFD700" : "#E0E0E0",
            fontSize: "1.5rem",
            marginRight: "2px",
          }}
        >
          ★
        </span>
      );
    }
    return <div style={{ marginBottom: "10px" }}>{stars}</div>;
  };

  return (
    <div>
      <Spinner overlay />
      <div className="card mt-3">
        <div className="card-body">
          <h2 className="card-title mb-4">Review Details</h2>

          {reviewData && reviewData.data && !isEditMode ? (
            <div>
              <div className="mb-3">
                <h4 className="mb-2">{reviewData.data.title || "No Title"}</h4>
                {renderStars(reviewData.data.rating)}
                <p className="text-muted mb-0">
                  <strong>Rating:</strong> {reviewData.data.rating || "N/A"} / 5
                </p>
              </div>

              <div className="mb-3">
                <strong>Package:</strong> {reviewData.data.package || "N/A"}
              </div>

              <div className="mb-3">
                <strong>Comment:</strong>
                <p className="mt-2">
                  {reviewData.data.comment || "No comment provided"}
                </p>
              </div>

              {reviewData.data.image_url && (
                <div className="mb-3">
                  <strong>Image:</strong>
                  <div className="mt-2">
                    <img
                      src={reviewData.data.image_url}
                      alt="Review"
                      style={{
                        maxWidth: "100%",
                        height: "auto",
                        borderRadius: "8px",
                        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                      }}
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  </div>
                </div>
              )}

              {reviewData.data.suggested_theme && (
                <div className="mb-3">
                  <strong>Suggested Theme:</strong>{" "}
                  {reviewData.data.suggested_theme}
                </div>
              )}

              <div className="mb-3">
                <strong>Customer:</strong> {reviewData.data.customer || "N/A"}
              </div>

              <div className="mb-3">
                <strong>Date:</strong> {formatDate(reviewData.data.date)}
              </div>

              <div className="d-flex justify-content-end gap-2">
                <GenericButton
                  label="Edit Review"
                  onClick={handleEditReview}
                />
                <GenericButton
                  label="Delete Review"
                  onClick={handleDeleteReview}
                />
              </div>
            </div>
          ) : (reviewData === null || isEditMode) ? (
            <div className="py-4">
              <h4 className="mb-3">{isEditMode ? "Edit Review" : "Submit a Review"}</h4>

              {om_token && hotelInfo && (
                <div
                  className="card mb-4"
                  style={{ backgroundColor: "#f8f9fa" }}
                >
                  <div className="card-body">
                    <h5 className="card-title mb-3">
                      Staycation Information
                    </h5>
                    <div className="mb-2">
                      <strong>Staycation Name:</strong> {hotelInfo.name}
                    </div>
                    <div className="mb-2">
                      <strong>Address:</strong> {hotelInfo.address}
                    </div>
                    <div className="mb-2">
                      <strong>Postal Code:</strong> {hotelInfo.postalCode}
                    </div>
                    <div className="mb-2">
                      <strong>Coordinates:</strong> {hotelInfo.latitude},{" "}
                      {hotelInfo.longitude}
                    </div>
                    {mapImage && (
                      <div className="mt-3">
                        <strong>Location Map:</strong>
                        <div className="mt-2">
                          <img
                            src={mapImage}
                            alt="Hotel Location Map"
                            className="img-fluid"
                            style={{
                              maxWidth: "100%",
                              height: "auto",
                              borderRadius: "8px",
                              boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {om_token && !hotelInfo && (
                <div className="alert alert-info mb-3" role="alert">
                  <small>
                    Hotel location information not found in OneMap for "
                    {hotel_name}". You can still submit your review.
                  </small>
                </div>
              )}

              {!om_token && (
                <div className="alert alert-warning mb-3" role="alert">
                  <small>
                    OneMap token not available. Staycation location information
                    cannot be displayed.
                  </small>
                </div>
              )}

              {submitError && (
                <div className="alert alert-danger" role="alert">
                  {submitError}
                </div>
              )}
              <form onSubmit={isEditMode ? handleUpdateReview : handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="rating" className="form-label">
                    Rating <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-select"
                    id="rating"
                    name="rating"
                    value={formData.rating}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">Select a rating</option>
                    <option value="1">1 - Poor</option>
                    <option value="2">2 - Fair</option>
                    <option value="3">3 - Good</option>
                    <option value="4">4 - Very Good</option>
                    <option value="5">5 - Excellent</option>
                  </select>
                </div>

                <div className="mb-3">
                  <label htmlFor="title" className="form-label">
                    Title <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    placeholder="Enter review title"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="comment" className="form-label">
                    Comment <span className="text-danger">*</span>
                  </label>
                  <textarea
                    className="form-control"
                    id="comment"
                    name="comment"
                    value={formData.comment}
                    onChange={handleInputChange}
                    placeholder="Share your experience..."
                    rows="4"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="image_url" className="form-label">
                    Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    className="form-control"
                    id="image_url"
                    name="image_url"
                    value={formData.image_url}
                    onChange={handleInputChange}
                    placeholder="https://example.com/image.jpg"
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="suggested_theme" className="form-label">
                    Suggested Theme (Optional)
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="suggested_theme"
                    name="suggested_theme"
                    value={formData.suggested_theme}
                    onChange={handleInputChange}
                    placeholder="e.g., Romantic, Family-friendly, Business"
                  />
                </div>

                <div className="mb-3">
                  <p className="text-muted small">
                    <strong>Package:</strong> {hotel_name}
                  </p>
                  <p className="text-muted small">
                    <strong>Check-in Date:</strong> {check_in_date}
                  </p>
                </div>

                <div className="d-flex justify-content-end gap-2">
                  {isEditMode && (
                    <GenericButton
                      label="Cancel"
                      onClick={() => {
                        setIsEditMode(false);
                        setSubmitError(null);
                        setFormData({
                          rating: "",
                          title: "",
                          comment: "",
                          image_url: "",
                          suggested_theme: "",
                        });
                      }}
                    />
                  )}
                  <GenericButton
                    label={isEditMode ? "Update Review" : "Submit Review"}
                    onClick={isEditMode ? handleUpdateReview : handleSubmit}
                    disabled={submitError ? true : false}
                  />
                </div>
              </form>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-muted">Loading review...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FormReview;
