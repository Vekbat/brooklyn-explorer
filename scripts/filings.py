"""Cross-check old footprints against DOB NOW. Do not automatically remove buildings."""
from fetch import *
def filings():
 w,s,e,n=bounds(extent.buffer(70))
 key='w9ak-ipjd'
 retrieve(soda+'/api/views/'+key+'.json',cache/(key+'.metadata.json'))
 select='bin,bbl,job_filing_number,house_no,street_name,filing_status,job_type,existing_stories,existing_height,proposed_no_of_stories,proposed_height,job_description,filing_date,current_status_date,first_permit_date,signoff_date,latitude,longitude'
 cond=f"latitude between '{s}' and '{n}' and longitude between '{e}' and '{w}' AND job_type IN ('New Building','Full Demolition','ALT-CO - New Building with Existing Elements to Remain')"
 d=retrieve(soda+'/resource/'+key+'.json',cache/'filings.json',{'$select':select,'$where':cond,'$limit':50000,'$order':'filing_date DESC'})
 assert len(d)<50000 and d
 # Some recently assigned BINs have no location in the job table.
 missing={q['bin'] for q in load(cache/'certificates.json') if 'New Building' in q.get('job_type','') and q.get('c_of_o_status')=='CO Issued'}-{r['bin'] for r in d}
 if missing:
  mask=','.join("'"+k+"'" for k in sorted(missing))
  extra=retrieve(soda+'/resource/'+key+'.json',cache/'jobs-extra.json',{'$select':select,'$where':f"bin in ({mask}) AND job_type='New Building'",'$limit':50000,'$order':'filing_date DESC'})
  d=d+extra
 write(cache/'jobs-all.json',d)
 print('Local new building & full demolition filings',len(d))
 return d
if __name__=='__main__':
 d=filings()
 bins={str(f['properties']['bin']) for f in load(cache/'buildings.json')['features']}
 for b in d:
  if b['bin'] not in bins or b['job_type']!='Full Demolition' or not b['job_filing_number'].endswith('I1'):continue
  print(b['bin'],b.get('house_no'),b.get('street_name'),b['job_filing_number'],b['filing_status'],b.get('signoff_date','')[:10],b.get('job_description','')[:55])
