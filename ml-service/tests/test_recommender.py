import unittest
from unittest.mock import patch

from models.recommender import vector_search_by_embedding


class FakeCollection:
    def aggregate(self, pipeline):
        self.pipeline = pipeline
        return []


class VectorSearchTests(unittest.TestCase):
    def test_excluding_product_keeps_limit_within_candidate_count(self):
        collection = FakeCollection()

        with patch("models.recommender.get_collection", return_value=collection):
            vector_search_by_embedding(
                query_embedding=[0.1, 0.2],
                top_k=50,
                num_candidates=50,
                exclude_asin="selected-product",
            )

        vector_search = collection.pipeline[0]["$vectorSearch"]
        self.assertEqual(vector_search["limit"], 51)
        self.assertEqual(vector_search["numCandidates"], 51)


if __name__ == "__main__":
    unittest.main()
