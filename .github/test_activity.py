"""Offline regressions for the scheduled public activity refresh."""
import base64
import datetime
import json
import unittest
from unittest.mock import patch
from urllib import error, parse

import activity

SHA = "a" * 40
NAME = "example-public/project"
URL = f"https://github.com/{NAME}/pull/17"
TRAILER = "Co-authored-by: Harshit-2118 <70027602+Harshit-2118@users.noreply.github.com>"
REPO = {"id": 17, "full_name": NAME, "private": False, "fork": False}
PR = {
    "number": 17, "html_url": URL, "title": "Public verified credit",
    "user": {"login": "other-author"}, "merged_at": "2026-12-04T18:00:00Z",
    "merge_commit_sha": SHA, "base": {"repo": {"id": 17, "private": False}},
}
CACHED = {"role": "co-author", "url": URL, "sha": SHA, "title": "Old title"}


def result(total=1, items=None, incomplete=False):
    return {"total_count": total, "items": items or [], "incomplete_results": incomplete}


def http_error(code):
    return error.HTTPError("https://api.github.com", code, "test", {}, None)


class SearchTests(unittest.TestCase):
    def test_incomplete_retries_without_emitting_partial_page(self):
        with patch.object(activity, "api", side_effect=[
            result(items=["incomplete"], incomplete=True),
            result(items=["verified"]),
        ]) as api, patch.object(activity.time, "sleep") as sleep:
            self.assertEqual(list(activity.search("commits", "query")), ["verified"])
            self.assertEqual(api.call_count, 2)
            sleep.assert_called_once_with(2)

    def test_persistent_incomplete_is_bounded(self):
        with patch.object(activity, "api", return_value=result(incomplete=True)) as api, patch.object(activity.time, "sleep"):
            with self.assertRaises(activity.IncompleteSearch):
                list(activity.search("commits", "query"))
            self.assertEqual(api.call_count, 2)

    def test_second_page_incomplete_never_yields_unverified_page(self):
        with patch.object(activity, "api", side_effect=[
            result(total=101, items=list(range(100))),
            result(total=101, items=[999], incomplete=True),
            result(total=101, items=[999], incomplete=True),
        ]), patch.object(activity.time, "sleep"):
            iterator=activity.search("commits","query")
            self.assertEqual([next(iterator) for _ in range(100)],list(range(100)))
            with self.assertRaises(activity.IncompleteSearch):
                next(iterator)

    def test_rate_limit_and_access_denials_do_not_retry(self):
        for status in (401, 403, 429):
            with self.subTest(status=status), patch.object(activity, "api", side_effect=http_error(status)) as api:
                with self.assertRaises(error.HTTPError):
                    list(activity.search("commits", "query"))
                api.assert_called_once()

    def test_search_cap_remains_fail_closed(self):
        with patch.object(activity, "api", return_value=result(total=1001)) as api:
            with self.assertRaises(activity.IncompleteSearch):
                list(activity.search("issues","query"))
            self.assertEqual(api.call_count,10)


class CachedCreditTests(unittest.TestCase):
    def test_retains_only_revalidated_public_merged_coauthor(self):
        records=[CACHED, {"role":"author","url":URL,"sha":SHA},
                 {"role":"co-author","url":None,"sha":SHA},
                 {"role":"co-author","url":"https://fake.invalid/x/y/pull/17","sha":SHA},
                 {"role":"co-author","url":URL,"sha":"bad"},
                 {"role":"co-author","url":"https://github.com/Harshit-2118/own/pull/1","sha":SHA}]
        with patch.object(activity,"previous_credits",return_value=records), patch.object(activity,"api",side_effect=[REPO,PR,{"sha":SHA,"commit":{"message":TRAILER}}]) as api:
            self.assertEqual(list(activity.retained_coauthors()),[(PR,SHA)])
            self.assertEqual(api.call_count,3)

    def test_invalid_or_private_candidates_not_retained(self):
        for candidate in ({**REPO,"private":True},{**REPO,"fork":True}):
            with self.subTest(candidate=candidate), patch.object(activity,"previous_credits",return_value=[CACHED]), patch.object(activity,"api",return_value=candidate) as api:
                self.assertEqual(list(activity.retained_coauthors()),[])
                api.assert_called_once()

    def test_unmerged_wrong_sha_wrong_identity_and_private_base(self):
        for pr, commit in [
            ({**PR,"merged_at":None},{"sha":SHA,"commit":{"message":TRAILER}}),
            (PR,{"sha":"b"*40,"commit":{"message":TRAILER}}),
            (PR,{"sha":SHA,"commit":{"message":"No coauthor trailer"}}),
            (PR,{"sha":SHA,"commit":{"message":TRAILER+"-lookalike"}}),
            ({**PR,"base":{"repo":{"id":17,"private":True}}},{"sha":SHA,"commit":{"message":TRAILER}}),
        ]:
            with self.subTest(pr=pr,commit=commit), patch.object(activity,"previous_credits",return_value=[CACHED]), patch.object(activity,"api",side_effect=[REPO,pr,commit]):
                self.assertEqual(list(activity.retained_coauthors()),[])

    def test_deleted_repo_is_not_republished(self):
        with patch.object(activity,"previous_credits",return_value=[CACHED]),patch.object(activity,"api",side_effect=http_error(404)):
            self.assertEqual(list(activity.retained_coauthors()),[])

    def test_previous_snapshot_absent_vs_permission_denial(self):
        with patch.object(activity,"api",side_effect=http_error(404)):
            self.assertEqual(activity.previous_credits(),[])
        with patch.object(activity,"api",side_effect=http_error(403)):
            with self.assertRaises(error.HTTPError):activity.previous_credits()

    def test_previous_snapshot_decodes_credits(self):
        body=base64.b64encode(json.dumps({"credits":[CACHED]}).encode()).decode()
        with patch.object(activity,"api",return_value={"content":body}):
            self.assertEqual(activity.previous_credits(),[CACHED])

    def test_membership_paginates_beyond_100(self):
        pr={**PR,"merge_commit_sha":"b"*40}
        with patch.object(activity,"api",side_effect=[[{"sha":"b"*40}]*100,[{"sha":SHA}]]) as api:
            self.assertTrue(activity.verified_coauthor(REPO,SHA,pr))
            self.assertEqual(api.call_count,2)
        with patch.object(activity,"api",return_value=[{"sha":"b"*40}]):
            self.assertFalse(activity.verified_coauthor(REPO,SHA,pr))


class CollectionTests(unittest.TestCase):
    def mock_api(self,path,body=None,method=None):
        if path=="graphql":
            today=datetime.datetime.now(datetime.timezone.utc).date()
            days=[{"date":(today-datetime.timedelta(days=i)).isoformat(),"contributionCount":i} for i in range(30)]
            return {"data":{"user":{"contributionsCollection":{"contributionCalendar":{"weeks":[{"contributionDays":days}]}}}}}
        if path.startswith("repos/"+activity.user+"/"):
            if "/commits?" in path:return []
            return {"private":False,"fork":False,"stargazers_count":0,"forks_count":0,"language":"Python"}
        if path==f"repos/{NAME}/commits/{SHA}/pulls":return [PR]
        raise AssertionError(path)

    def test_incomplete_coauthor_search_does_not_block_current_authors(self):
        author={**PR,"html_url":"https://github.com/new/public/pull/208","user":{"login":activity.user},"title":"New merge"}
        obj={"repository":REPO,"sha":SHA,"commit":{"message":TRAILER}}
        queries=[]
        def search(kind,q):
            if kind=="issues":
                yield author
                return
            queries.append(q)
            yield obj
            raise activity.IncompleteSearch("partial")
        with patch.object(activity,"api",side_effect=self.mock_api), patch.object(activity,"search",side_effect=search), patch.object(activity,"retained_coauthors",return_value=[(PR,SHA)]):
            data=activity.collect()
        self.assertEqual(len(data["days"]),30)
        self.assertEqual(len(data["stats"]),5)
        self.assertFalse(data["coauthor_search_complete"])
        self.assertEqual({c["url"]:c["role"] for c in data["credits"]},{author["html_url"]:"author",URL:"co-author"})
        self.assertEqual(len(queries),3)

    def test_complete_search_marks_fresh_discovery(self):
        with patch.object(activity,"api",side_effect=self.mock_api), patch.object(activity,"search",return_value=iter([])), patch.object(activity,"retained_coauthors",return_value=[(PR,SHA)]):
            data=activity.collect()
        self.assertTrue(data["coauthor_search_complete"])
        self.assertEqual(len(data["credits"]),1)

    def test_incomplete_author_search_never_publishes_false_total(self):
        with patch.object(activity,"api",side_effect=self.mock_api),patch.object(activity,"search",side_effect=activity.IncompleteSearch("authors")):
            with self.assertRaises(activity.IncompleteSearch):
                activity.collect()

    def test_failed_auth_or_quota_is_not_swallowed(self):
        with patch.object(activity,"api",side_effect=self.mock_api),patch.object(activity,"search",side_effect=[iter([]), http_error(403)]),patch.object(activity,"retained_coauthors",return_value=[]):
            with self.assertRaises(error.HTTPError):
                activity.collect()


if __name__=="__main__":
    unittest.main()
