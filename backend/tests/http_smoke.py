"""Run from backend with python -m tests.http_smoke in a fresh process."""
if __name__ != "__main__":
    raise RuntimeError("Run this smoke test as a standalone module")

import os, tempfile, threading, socket, time, json, http.client, uvicorn
with tempfile.TemporaryDirectory() as tmp:
    os.environ.update(DATABASE_URL="sqlite:///"+tmp.replace("\\","/")+"/db.sqlite",JWT_SECRET="tests-only")
    os.environ["DNF_DATA_DIR"]=tmp
    import main
    from create_admin import create_owner
    from database import SessionLocal
    sock=socket.socket()
    sock.bind(("127.0.0.1",0))
    server=uvicorn.Server(uvicorn.Config(main.app,log_level="error",host="127.0.0.1"))
    thread=threading.Thread(target=server.run,kwargs={"sockets":[sock]},daemon=True)
    thread.start()
    try:
        for i in range(100):
            if server.started: break
            time.sleep(.03)
        def call(method, path, data=None, token="", status=200):
            con=http.client.HTTPConnection(*sock.getsockname(),timeout=5)
            headers={"Content-Type":"application/json"}
            if token: headers["Authorization"]="Bearer "+token
            con.request(method,path,json.dumps(data) if data else None,headers)
            res=con.getresponse()
            print(method,path,res.status)
            assert res.status==status
            return res.read() if res.getheader("content-type")=="application/pdf" else json.loads(res.read())
        def signup(name):
            body={"email":name+"@example.com","password":"test-only-123"}
            user=call("POST","/auth/signup",dict(name=name,**body))
            return user["id"],body
        uid,b=signup("buyer")
        call("POST","/auth/login",b,status=403)
        a={"email":"owner@example.com","password":"test-only-123"}
        with SessionLocal() as db:
            create_owner(db, a["email"], a["password"])
        admin=call("POST","/auth/login",a)["access_token"]
        call("PUT",f"/users/{uid}/approve",token=admin)
        user=call("POST","/auth/login",b)["access_token"]
        call("GET","/users/",token=user,status=403)
        call("GET","/auth/me",token=user)
        p=call("POST","/products/",{"name":"demo","base_price":10,"stock_amount":3},admin)
        call("GET","/products/")
        call("POST","/cart/add",{"product_id":p["id"],"quantity":0},user,422)
        call("POST","/cart/add",{"product_id":p["id"],"quantity":2},user)
        o=call("POST","/orders/create",{"contact_method":"email","contact_value":b["email"]},user)
        assert call("GET",f"/orders/{o['id']}",token=user)["total_price"]==20
        call("GET","/analytics/dashboard",token=admin)
        call("GET","/health")
        call("GET","/blender/models/1/schema",status=401)
        call("PUT","/blender/models/1/schema",{},user,403)
        quote=call("POST","/orders/custom",{"product_id":p["id"],"slots":{"S":{"Width":2}}},user)
        call("GET",quote["items"][0]["configuration"]["pdf_url"],status=404)
        pdf="/orders/"+str(quote["id"])+"/quote.pdf"
        call("GET",pdf,status=401)
        assert call("GET",pdf,token=user).startswith(b"%PDF")
        assert call("GET",pdf,token=admin).startswith(b"%PDF")
        print("API paths",len(main.app.openapi()["paths"]))
    finally:
        server.should_exit=True
        thread.join(4)
        main.engine.dispose()
