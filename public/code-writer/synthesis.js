(function(){
"use strict";
function jsProject(typed){
 const ext=typed?"ts":"js";
 const code=[
  "export function evaluate(expression"+(typed?": string":"")+")"+(typed?": number":"")+" {",
  "  let i=0; const s=String(expression).replace(/\\s+/g,\"\");",
  "  function number(){const start=i;while(/[0-9.]/.test(s[i]||\"\"))i++;const raw=s.slice(start,i);if(!raw||(raw.match(/\\./g)||[]).length>1)throw Error(\"Expected a number\");const v=Number(raw);if(!Number.isFinite(v))throw Error(\"Invalid number\");return v;}",
  "  function factor(){if(s[i]===\"(\"){i++;const v=sum();if(s[i++]!==\")\")throw Error(\"Missing closing parenthesis\");return v;}return number();}",
  "  function unary(){if(s[i]===\"+\"){i++;return unary();}if(s[i]===\"-\"){i++;return -unary();}return power();}",
  "  function power(){let v=factor();if(s[i]===\"^\"){i++;const e=unary();if(Math.abs(e)>1000)throw Error(\"Exponent too large\");v=v**e;}return v;}",
  "  function product(){let v=unary();while([\"*\",\"/\",\"%\"].includes(s[i])){const op=s[i++],r=unary();if((op===\"/\"||op===\"%\")&&r===0)throw Error(\"Division by zero\");v=op===\"*\"?v*r:op===\"/\"?v/r:v%r;}return v;}",
  "  function sum(){let v=product();while(s[i]===\"+\"||s[i]===\"-\"){const op=s[i++],r=product();v=op===\"+\"?v+r:v-r;}return v;}",
  "  if(!s)throw Error(\"Expression is empty\");const result=sum();if(i!==s.length)throw Error(\"Unexpected character: \"+s[i]);if(!Number.isFinite(result))throw Error(\"Result is not finite\");return result;",
  "}"
 ].join("\n")+"\n";
 const main=[
  "import { createInterface } from \"node:readline\";",
  "import { evaluate } from \"./calculator.js\";",
  "const rl=createInterface({input:process.stdin,output:process.stdout,prompt:\"calc> \"});",
  "console.log(\"HAxBRO calculator · type q to quit\");rl.prompt();",
  "rl.on(\"line\",line=>{const s=line.trim();if([\"q\",\"quit\",\"exit\"].includes(s.toLowerCase()))return rl.close();if(s){try{console.log(evaluate(s));}catch(e){console.error(\"Error:\",e.message);}}rl.prompt();});"
 ].join("\n")+"\n";
 const tests=[
  "import test from \"node:test\";",
  "import assert from \"node:assert/strict\";",
  "import { evaluate } from \"../src/calculator.js\";",
  "test(\"precedence and parentheses\",()=>{assert.equal(evaluate(\"2+3*4\"),14);assert.equal(evaluate(\"(2+3)*4\"),20);});",
  "test(\"powers and unary precedence\",()=>{assert.equal(evaluate(\"2^3\"),8);assert.equal(evaluate(\"-2+5\"),3);assert.equal(evaluate(\"-2^2\"),-4);assert.equal(evaluate(\"2^-2\"),0.25);});",
  "test(\"division by zero\",()=>{assert.throws(()=>evaluate(\"1/0\"),/Division by zero/);});",
  "test(\"invalid input\",()=>{assert.throws(()=>evaluate(\"2+x\"));});"
 ].join("\n")+"\n";
 const pkg={name:"haxbro-calculator",version:"1.0.0",private:true,type:"module",scripts:{start:typed?"tsx src/main.ts":"node src/main.js",test:typed?"node --import tsx --test":"node --test"},...(typed?{devDependencies:{typescript:"^5.6.0",tsx:"^4.19.0"}}:{})};
 return [
  {path:"src/calculator."+ext,content:code},
  {path:"src/main."+ext,content:main},
  {path:"test/calculator.test."+ext,content:tests},
  {path:"package.json",content:JSON.stringify(pkg,null,2)+"\n"},
  {path:"README.md",content:"HAxBRO "+(typed?"TypeScript":"JavaScript")+" Calculator\n\nRun with Node.js using npm start. Run tests using npm test. TypeScript uses the included tsx runtime.\n\nSupports parentheses, unary signs, +, -, *, /, %, exponentiation, precedence and invalid-input handling. No eval is used.\n"}
 ];
}
function goProject(){
 const main=[
 "package main",
 "import (\"bufio\"; \"errors\"; \"fmt\"; \"math\"; \"os\"; \"strconv\"; \"strings\")",
 "type parser struct { s []rune; i int }",
 "func (p *parser) skip(){for p.i<len(p.s)&&p.s[p.i]==' '{p.i++}}",
 "func (p *parser) take(c rune)bool{p.skip();if p.i<len(p.s)&&p.s[p.i]==c{p.i++;return true};return false}",
 "func (p *parser) number()(float64,error){p.skip();a:=p.i;dots:=0;for p.i<len(p.s)&&((p.s[p.i]>='0'&&p.s[p.i]<='9')||p.s[p.i]=='.'){if p.s[p.i]=='.'{dots++};p.i++};if a==p.i||dots>1{return 0,errors.New(\"expected a number\")};return strconv.ParseFloat(string(p.s[a:p.i]),64)}",
 "func (p *parser) factor()(float64,error){if p.take('('){v,e:=p.sum();if e!=nil{return 0,e};if !p.take(')'){return 0,errors.New(\"missing closing parenthesis\")};return v,nil};return p.number()}",
 "func (p *parser) unary()(float64,error){if p.take('+'){return p.unary()};if p.take('-'){v,e:=p.unary();return -v,e};return p.power()}",
 "func (p *parser) power()(float64,error){v,e:=p.factor();if e!=nil{return 0,e};if p.take('^'){r,e:=p.unary();if e!=nil{return 0,e};if r>1000||r < -1000{return 0,errors.New(\"exponent too large\")};v=pow(v,r)};return v,nil}",
 "func pow(a,b float64)float64{return math.Pow(a,b)}",
 "func (p *parser) product()(float64,error){v,e:=p.unary();if e!=nil{return 0,e};for{p.skip();if p.i>=len(p.s)||!strings.ContainsRune(\"*/%\",p.s[p.i]){return v,nil};op:=p.s[p.i];p.i++;r,e:=p.unary();if e!=nil{return 0,e};if(op=='/'||op=='%')&&r==0{return 0,errors.New(\"division by zero\")};if op=='*'{v*=r}else if op=='/'{v/=r}else{v=math.Mod(v,r)}}}",
 "func (p *parser) sum()(float64,error){v,e:=p.product();if e!=nil{return 0,e};for{p.skip();if p.i>=len(p.s)||(p.s[p.i]!='+'&&p.s[p.i]!='-'){return v,nil};op:=p.s[p.i];p.i++;r,e:=p.product();if e!=nil{return 0,e};if op=='+'{v+=r}else{v-=r}}}",
 "func evaluate(s string)(float64,error){p:=&parser{s:[]rune(strings.TrimSpace(s))};if len(p.s)==0{return 0,errors.New(\"empty expression\")};v,e:=p.sum();if e!=nil{return 0,e};p.skip();if p.i!=len(p.s){return 0,errors.New(\"unexpected character\")};return v,nil}",
 "func main(){fmt.Println(\"HAxBRO calculator · type q to quit\");sc:=bufio.NewScanner(os.Stdin);for{fmt.Print(\"calc> \");if !sc.Scan(){break};s:=strings.TrimSpace(sc.Text());if s==\"q\"||s==\"quit\"||s==\"exit\"{break};if s==\"\"{continue};v,e:=evaluate(s);if e!=nil{fmt.Fprintln(os.Stderr,\"Error:\",e)}else{fmt.Println(v)}}}"
 ].join("\n")+"\n";
 const tests=[
 "package main",
 "import \"testing\"",
 "func TestEvaluate(t *testing.T){cases:=map[string]float64{\"2+3*4\":14,\"(2+3)*4\":20,\"2^3\":8,\"-2+5\":3,\"-2^2\":-4,\"2^-2\":0.25};for in,want:=range cases{got,e:=evaluate(in);if e!=nil||got!=want{t.Fatalf(\"%s got %v err %v want %v\",in,got,e,want)}}}",
 "func TestInvalid(t *testing.T){if _,e:=evaluate(\"1/0\");e==nil{t.Fatal(\"expected division error\")};if _,e:=evaluate(\"2+x\");e==nil{t.Fatal(\"expected parse error\")}}"
 ].join("\n")+"\n";
 return [{path:"go.mod",content:"module haxbro-calculator\n\ngo 1.21\n"},{path:"main.go",content:main},{path:"main_test.go",content:tests},{path:"README.md",content:"HAxBRO Go Calculator\n\nRun with go run . and test with go test ./... . Supports precedence, parentheses, unary signs, exponentiation and invalid-input handling. Uses only the Go standard library.\n"}];
}
function javaProject(){
 const main=[
 "import java.util.Scanner;",
 "public final class Main {",
 " static final class Parser {",
 "  final String s; int i=0; Parser(String s){this.s=s.replaceAll(\"\\\\s+\",\"\");}",
 "  boolean take(char c){if(i<s.length()&&s.charAt(i)==c){i++;return true;}return false;}",
 "  double number(){int a=i,d=0;while(i<s.length()&&(Character.isDigit(s.charAt(i))||s.charAt(i)=='.')){if(s.charAt(i)=='.')d++;i++;}if(a==i||d>1)throw new IllegalArgumentException(\"Expected a number\");return Double.parseDouble(s.substring(a,i));}",
 "  double factor(){if(take('(')){double v=sum();if(!take(')'))throw new IllegalArgumentException(\"Missing closing parenthesis\");return v;}return number();}",
 "  double unary(){if(take('+'))return unary();if(take('-'))return -unary();return power();}",
 "  double power(){double v=factor();if(take('^')){double e=unary();if(Math.abs(e)>1000)throw new IllegalArgumentException(\"Exponent too large\");v=Math.pow(v,e);}return v;}",
 "  double product(){double v=unary();while(i<s.length()&&\"*/%\".indexOf(s.charAt(i))>=0){char op=s.charAt(i++);double r=unary();if((op=='/'||op=='%')&&r==0)throw new IllegalArgumentException(\"Division by zero\");v=op=='*'?v*r:op=='/'?v/r:v%r;}return v;}",
 "  double sum(){double v=product();while(i<s.length()&&(s.charAt(i)=='+'||s.charAt(i)=='-')){char op=s.charAt(i++);double r=product();v=op=='+'?v+r:v-r;}return v;}",
 "  double run(){if(s.isEmpty())throw new IllegalArgumentException(\"Empty expression\");double v=sum();if(i!=s.length())throw new IllegalArgumentException(\"Unexpected character\");if(!Double.isFinite(v))throw new IllegalArgumentException(\"Result not finite\");return v;}",
 " }",
 " static double evaluate(String s){return new Parser(s).run();}",
 " public static void main(String[] args){try(Scanner in=new Scanner(System.in)){System.out.println(\"HAxBRO calculator · type q to quit\");while(true){System.out.print(\"calc> \");if(!in.hasNextLine())break;String s=in.nextLine().trim();if(s.equalsIgnoreCase(\"q\")||s.equalsIgnoreCase(\"quit\")||s.equalsIgnoreCase(\"exit\"))break;if(s.isEmpty())continue;try{System.out.println(evaluate(s));}catch(IllegalArgumentException e){System.err.println(\"Error: \"+e.getMessage());}}}}",
 "}"
 ].join("\n")+"\n";
 const tests=[
 "public final class MainTest {",
 " static void check(String s,double w){if(Math.abs(Main.evaluate(s)-w)>1e-9)throw new AssertionError(s);}",
 " public static void main(String[] args){check(\"2+3*4\",14);check(\"(2+3)*4\",20);check(\"2^3\",8);check(\"-2^2\",-4);check(\"2^-2\",0.25);try{Main.evaluate(\"1/0\");throw new AssertionError(\"zero accepted\");}catch(IllegalArgumentException expected){}System.out.println(\"All calculator tests passed.\");}",
 "}"
 ].join("\n")+"\n";
 return [{path:"Main.java",content:main},{path:"MainTest.java",content:tests},{path:"README.md",content:"HAxBRO Java Calculator\n\nRequires JDK 17+. Compile with javac Main.java MainTest.java; run with java Main; test with java MainTest. Supports arithmetic precedence, parentheses, unary signs, powers and invalid-input checks. No eval.\n"}];
}
function runTests(files,language){
 const lang=String(language||"").toLowerCase();
 if(!["javascript","js","typescript","ts"].includes(lang))return {available:false,executed:false,passed:0,total:0,note:"This workspace has no safe in-browser runtime for this target language. A native test suite is included in the generated project."};
 const ext=lang==="typescript"||lang==="ts"?"ts":"js";
 const file=(files||[]).find(f=>f.path==="src/calculator."+ext);
 if(!file)return {available:false,executed:false,passed:0,total:0,note:"No known calculator adapter source was found for the runtime test harness."};
 let source=String(file.content||"").replace(/^export\s+/m,"");
 if(ext==="ts")source=source.replace(/expression:\s*string\)\s*:\s*number/,"expression)");
 const tests=[];
 try{
  const evaluate=new Function(source+";return evaluate;")();
  const cases=[["precedence","2 + 3 * 4",14],["parentheses","(2 + 3) * 4",20],["right-associative exponent","2^3^2",512],["unary precedence","-2^2",-4],["negative exponent","2^-2",0.25],["decimal arithmetic","1.5 + 2.25",3.75]];
  for(const [name,input,expected] of cases){try{const actual=evaluate(input),ok=Math.abs(actual-expected)<1e-10;tests.push({name,ok,expected,actual});}catch(e){tests.push({name,ok:false,error:String(e.message||e)});}}
  for(const [name,input,pattern] of [["division by zero","1/0",/Division by zero/],["invalid token","2+x",/Unexpected character|Expected a number/],["exponent limit","2^1001",/Exponent too large/]]){let ok=false,error="";try{evaluate(input)}catch(e){error=String(e.message||e);ok=pattern.test(error)}tests.push({name,ok,error});}
 }catch(error){return {available:true,executed:false,passed:0,total:0,tests,error:String(error.message||error),note:"The generated source could not be loaded by the local runtime harness."};}
 const passed=tests.filter(t=>t.ok).length;
 return {available:true,executed:true,passed,total:tests.length,tests,engine:"HAxBRO in-browser adapter runtime harness"};
}
function synthesize(request,language){
 const q=String(request||"").toLowerCase(),l=String(language||"").toLowerCase();
 if(!/\b(calculator|arithmetic|math tool|calculate|expression)\b/.test(q))return null;
 if(["javascript","js"].includes(l))return {files:jsProject(false),language:"JavaScript",kind:"Safe arithmetic CLI calculator",engine:"HAxBRO synthesis adapters 1.0"};
 if(["typescript","ts"].includes(l))return {files:jsProject(true),language:"TypeScript",kind:"Safe arithmetic CLI calculator",engine:"HAxBRO synthesis adapters 1.0"};
 if(l==="go")return {files:goProject(),language:"Go",kind:"Safe arithmetic CLI calculator",engine:"HAxBRO synthesis adapters 1.0"};
 if(l==="java")return {files:javaProject(),language:"Java",kind:"Safe arithmetic CLI calculator",engine:"HAxBRO synthesis adapters 1.0"};
 return null;
}
window.HAxBROSynthesis=Object.freeze({version:"1.2.0-disabled",synthesize:()=>null,runTests,capabilities:()=>({generationEnabled:false,templateAdapters:false,deterministicSynthesis:false,reason:"Predefined synthesis adapters are disabled in Code Writer."})});
})();