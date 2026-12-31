p='.claude/skills/api-flow/SKILL.md'
s=open(p,encoding='utf-8').read()
def sub(old,new):
    global s
    assert s.count(old)==1,old
    s=s.replace(old,new)
sub("""## 1. Create
""", """## Source and format rules

Put these, word for word, in the prompts of stages 1 and 2. The project's `SubagentStop` hook checks for them.

> The API specification is a source too: it decides paths, methods, schemas and status codes, and the BRD decides business behavior. Append its text to `source.txt` so that it can be quoted. A conflict between the two is a question.
> Add an `Endpoint` column at the end (method and path, such as `POST /users`). Where no source gives the status code, write `UNDEFINED Qn: NEEDS CLARIFICATION`; never invent one.
> If a hook sends you back while you are waiting for the user's answers, or asks for something no source gives, say so and return the questions. Do not add cases or results to satisfy it.

## 1. Create
""")
sub("Scope: `<scope or \"all\">`. Output folder: `<out>`.", "Scope: `<scope or \"all\">`. Output folder: `<out>`. `<source and format rules>`")
sub("Keep the 12 columns and the rules of", "`<source and format rules>` Scope: `<scope or \"all\">`. User's answers: `<answers or \"none\">`. Keep the 12 columns, the `Endpoint` column and the rules of")
sub("and `<out>/enhanced/test-cases.md`. Do its", "`<out>/enhanced/test-cases.md`, the scope and the user's answers. Do its")
open(p,'w',encoding='utf-8',newline='\n').write(s)
