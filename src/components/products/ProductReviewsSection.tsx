"use client";

import React, { useState, useEffect } from "react";
import { Star, MessageSquare, Check, ShieldCheck, Send } from "lucide-react";

interface Review {
  id: string;
  rating: number;
  reviewerName: string;
  comment: string;
  feedbackType?: string;
  createdAt: string;
}

interface ProductReviewsSectionProps {
  slug: string;
  productName: string;
}

export default function ProductReviewsSection({ slug, productName }: ProductReviewsSectionProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(5.0);
  const [reviewsCount, setReviewsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewerName, setReviewerName] = useState("");
  const [comment, setComment] = useState("");
  const [feedbackType, setFeedbackType] = useState("GENERAL");
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchReviews = async () => {
    try {
      const res = await fetch(`/api/products/${slug}/reviews`);
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
        setAverageRating(data.averageRating || 5.0);
        setReviewsCount(data.count || 0);
      }
    } catch (err) {
      console.error("Error fetching reviews:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [slug]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim() || !comment.trim()) {
      setErrorMsg("Please provide your name and review comments.");
      return;
    }
    setErrorMsg("");
    setSubmitting(true);

    try {
      const res = await fetch(`/api/products/${slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          reviewerName,
          comment,
          feedbackType,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to submit review.");
      } else {
        setSubmitSuccess(true);
        setComment("");
        fetchReviews();
        setTimeout(() => setSubmitSuccess(false), 4000);
      }
    } catch (err) {
      setErrorMsg("Network error submitting review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="pt-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--ink)]">
            Ratings &amp; reviews
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Verified customer feedback on surface finish, accuracy, and strength.
          </p>
        </div>

        <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] self-start sm:self-auto">
          <div className="flex items-center gap-1.5">
            <Star className="w-4 h-4 fill-[var(--accent)] text-[var(--accent)]" />
            <span className="text-sm font-bold text-[var(--ink)]">{averageRating.toFixed(1)}</span>
          </div>
          <span className="h-4 w-px bg-[var(--border-subtle)]" />
          <span className="text-xs text-[var(--ink-muted)]">
            {reviewsCount} {reviewsCount === 1 ? "review" : "reviews"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 app-card p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-[var(--ink)]">Write a review</h3>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Share how your print arrived and performed.
            </p>
          </div>

          <form onSubmit={handleSubmitReview} className="space-y-4 text-sm">
            <div>
              <label className="text-xs font-semibold text-[var(--ink)] block mb-1.5">
                Your rating
              </label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[var(--bg-canvas)] transition-colors"
                    aria-label={`${star} stars`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        (hoverRating || rating) >= star
                          ? "fill-[var(--accent)] text-[var(--accent)]"
                          : "text-[var(--border-strong)]"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                Your name *
              </label>
              <input
                type="text"
                required
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="e.g. Vikram Sharma"
                className="app-input w-full h-11 px-3.5 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                Quality focus
              </label>
              <select
                value={feedbackType}
                onChange={(e) => setFeedbackType(e.target.value)}
                className="app-input w-full h-11 px-3.5 text-sm"
              >
                <option value="GENERAL">General experience</option>
                <option value="DIMENSIONAL_ACCURACY">Dimensional accuracy &amp; fit</option>
                <option value="SURFACE_FINISH">Surface finish &amp; layers</option>
                <option value="MECHANICAL_STRENGTH">Mechanical strength</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                Review *
              </label>
              <textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Describe print finish, strength, and packaging..."
                className="app-input w-full p-3.5 text-sm resize-none"
              />
            </div>

            {errorMsg && <p className="text-[var(--accent)] text-xs font-medium">{errorMsg}</p>}

            {submitSuccess && (
              <div className="p-3 rounded-[14px] bg-emerald-500/15 text-emerald-700 text-xs flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>Thank you! Your review has been submitted for moderation and will appear once approved.</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-full app-pill-accent disabled:opacity-50 font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? "Submitting..." : "Submit review"}</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-3">
          {loading ? (
            <div className="app-card p-8 text-center text-xs text-[var(--ink-muted)]">
              Loading reviews...
            </div>
          ) : reviews.length === 0 ? (
            <div className="app-card p-10 text-center space-y-2">
              <MessageSquare className="w-7 h-7 text-[var(--ink-muted)] mx-auto" />
              <h4 className="text-sm font-bold text-[var(--ink)]">No reviews yet</h4>
              <p className="text-xs text-[var(--ink-muted)] max-w-xs mx-auto">
                Be the first to review {productName}.
              </p>
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="app-card p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-[var(--bg-canvas)] flex items-center justify-center font-bold text-xs text-[var(--ink)]">
                      {rev.reviewerName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-sm text-[var(--ink)]">
                          {rev.reviewerName}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-700">
                          <ShieldCheck className="w-3 h-3" /> Verified
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < rev.rating
                            ? "fill-[var(--accent)] text-[var(--accent)]"
                            : "text-[var(--border-strong)]"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {rev.feedbackType && rev.feedbackType !== "GENERAL" && (
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--bg-canvas)] text-[var(--ink-muted)]">
                    {rev.feedbackType.replace(/_/g, " ").toLowerCase()}
                  </span>
                )}

                <p className="text-sm text-[var(--ink)] leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
