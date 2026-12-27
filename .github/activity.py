"""Collect public GitHub data. Never include raw identities, credentials or private repositories."""
import os, json, base64, re, datetime, time
from urllib import request, parse, error
user='Harshit-2118'
repo='Harshit-2118/harshit-2118.github.io'
projects=['llm-budget-lab','ReviewSense-IMDB','IPO-Analysis','quasi-hex-project','quantum-safe']
def api(path, body=None, method=None):
    req=request.Request('https://api.github.com/'+path, data=json.dumps(body).encode() if body else None,method=method,
        headers={'Authorization':'Bearer '+os.environ['GH_TOKEN'],'Accept':'application/vnd.github+json','Content-Type':'application/json'})
    with request.urlopen(req,timeout=25) as f:return json.load(f)
class IncompleteSearch(RuntimeError):
    """GitHub did not return a complete result set."""

def search(kind,q):
    for page in range(1,11):
        path='search/'+kind+'?'+parse.urlencode(dict(q=q,per_page=100,page=page))
        for attempt in range(2):
            r=api(path)
            if not r['incomplete_results']:break
            if attempt==0:time.sleep(2)
        else:
            raise IncompleteSearch('Incomplete '+kind+' search')
        yield from r['items']
        if page*100>=r['total_count']:return
    raise IncompleteSearch('Search needs date partitioning')

PR_URL=re.compile(r'https://github.com/([a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+)/pull/([0-9]+)')
COAUTHOR=re.compile(r'(?im)^co-authored-by:[ \t]*[^<\n]+<(?:70027602\+)?Harshit-2118@users\.noreply\.github\.com>[ \t]*$')

def previous_credits():
    """Read the previous snapshot, never trusting a cached credit by itself."""
    try:
        result=api('repos/'+repo+'/contents/activity.json?ref=orbit-data')
    except error.HTTPError as e:
        if e.code==404:return []
        raise
    snapshot=json.loads(base64.b64decode(result['content']))
    credits=snapshot.get('credits',[])
    if not isinstance(credits,list):raise ValueError('Invalid prior credits')
    return credits

def verified_coauthor(repo_info,sha,pr):
    """Only merged PRs in the exact public, non-fork repository qualify."""
    if repo_info['private'] or repo_info['fork']:return False
    if pr['base']['repo']['id']!=repo_info['id'] or pr['base']['repo'].get('private',True) or not pr['merged_at']:return False
    if pr['merge_commit_sha']==sha:return True
    # GitHub caps PR commit listings at 250; never assume an unlisted SHA belongs.
    for page in range(1,4):
        commits=api('repos/'+repo_info['full_name']+'/pulls/'+str(pr['number'])+'/commits?per_page=100&page='+str(page))
        if any(c['sha']==sha for c in commits):return True
        if len(commits)<100:return False
    return False

def retained_coauthors():
    """Recheck previously proven credits via their exact public repo, PR and commit."""
    for credit in previous_credits():
        if not isinstance(credit,dict) or credit.get('role')!='co-author':continue
        url=credit.get('url')
        if not isinstance(url,str):continue
        match=PR_URL.fullmatch(url)
        sha=credit.get('sha')
        if not match or not isinstance(sha,str) or not re.fullmatch('[a-f0-9]{40}',sha):continue
        name,number=match.groups()
        if name.split('/')[0].lower()==user.lower():continue
        try:
            info=api('repos/'+name)
            if info['private'] or info['fork']:continue
            pr=api('repos/'+name+'/pulls/'+number)
            if pr['html_url'].lower()!=credit['url'].lower():continue
            commit=api('repos/'+name+'/commits/'+sha)
            if commit['sha']!=sha or not COAUTHOR.search(commit['commit']['message']):continue
            if verified_coauthor(info,sha,pr):yield pr,sha
        except error.HTTPError as e:
            if e.code==404:continue
            raise

def collect():
    today=datetime.datetime.now(datetime.timezone.utc).date()
    first=(today-datetime.timedelta(days=29)).isoformat()
    data=api('graphql',{'variables':{'start':first+'T00:00:00Z','end':datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')},'query':'''query($start: DateTime!, $end: DateTime!){user(login:"Harshit-2118"){contributionsCollection(from:$start,to:$end){contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}'''})
    days={d['date']:d['contributionCount'] for w in data['data']['user']['contributionsCollection']['contributionCalendar']['weeks'] for d in w['contributionDays']}
    days={d:n for d,n in days.items() if first<=d<=today.isoformat()}
    if len(days)!=30:raise ValueError('Incomplete 30-day calendar')
    stats=[];commits=[]
    for name in projects:
        path='repos/'+user+'/'+name
        r=api(path)
        if r['private'] or r['fork']:continue
        stats.append(dict(name=name,stars=r['stargazers_count'],forks=r['forks_count'],language=r['language']))
        for a in api(path+'/commits?author='+user+'&per_page=5&since='+first+'T00:00:00Z'):
            if a['commit']['committer']['date'][:10]<first:continue
            commits.append(dict(name=name,sha=a['sha'],date=a['commit']['committer']['date'],title=a['commit']['message'].splitlines()[0][:120]))
    credits={}
    def add(pr,role,sha=None):
        url=pr['html_url']
        if not re.fullmatch('https://github.com/[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+/pull/[0-9]+',url):return
        if url.split('/')[3].lower()==user.lower() or url in credits:return
        date=pr.get('merged_at') or pr.get('pull_request',{}).get('merged_at')
        if date:credits[url]=dict(url=url,role=role,date=date[:10],title=pr['title'][:160],sha=sha)
    for pr in search('issues','is:pr is:merged is:public author:'+user):
        if pr['user']['login'].lower()==user.lower():add(pr,'author')
    # Retain independently revalidated credits even when search indexing is incomplete.
    for pr,sha in retained_coauthors():
        add(pr,'author' if pr['user']['login'].lower()==user.lower() else 'co-author',sha)
    seen=set()
    coauthor_search_complete=True
    for query in ['"Co-authored-by: Harshit-2118"','"Co-authored-by" "70027602+Harshit-2118"','"Co-authored-by: Harshit Upadhyay"']:
        try:
            for obj in search('commits',query):
                r=obj['repository'];sha=obj['sha']
                if r['private'] or r['fork'] or (r['id'],sha) in seen:continue
                seen.add((r['id'],sha))
                if not COAUTHOR.search(obj['commit']['message']):continue
                for pr in api('repos/'+r['full_name']+'/commits/'+sha+'/pulls'):
                    if not verified_coauthor(r,sha,pr):continue
                    add(pr,'author' if pr['user']['login'].lower()==user.lower() else 'co-author',sha)
        except IncompleteSearch:
            coauthor_search_complete=False
            print('::warning::GitHub co-author search incomplete; retained independently verified credits. New co-author discoveries may be delayed.')
    return dict(updated=datetime.datetime.now(datetime.timezone.utc).isoformat(),days=days,stats=stats,commits=sorted(commits,key=lambda a:a['date'],reverse=True)[:5],credits=list(credits.values()),coauthor_search_complete=coauthor_search_complete)
def publish(data):
    root='repos/'+repo+'/contents/activity.json'
    prev=None
    try:prev=api(root+'?ref=orbit-data')['sha']
    except error.HTTPError as e:
        if e.code!=404:raise
        try:api('repos/'+repo+'/git/ref/heads/orbit-data')
        except error.HTTPError as missing:
            if missing.code!=404:raise
            api('repos/'+repo+'/git/refs',{'ref':'refs/heads/orbit-data','sha':os.environ['GITHUB_SHA']})
    body=dict(branch='orbit-data',message='Refresh public GitHub activity',content=base64.b64encode(json.dumps(data).encode()).decode())
    if prev:body['sha']=prev
    api(root,body,'PUT')
    print(len(data['days']),'days,',len(data['credits']),'PRs,',len(data['stats']),'repositories')
if __name__=='__main__':publish(collect())
